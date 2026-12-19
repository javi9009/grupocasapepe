// apepe-solicitud-correo — recepción le manda un correo al huésped desde su solicitud.
//
// Javi, 19-dic-2026: «poner ahí enviar mail al cliente y mandarle mail desde
// aquí (…) que se vea toda la conversación con el cliente independientemente
// de la plataforma y de forma cronológica».
//
// Sale desde el buzón de recepción de su casa, con respuesta a ese mismo buzón,
// y se apunta en el hilo de la solicitud (apepe_tickets.conversacion) con
// canal «mail», quién lo mandó y cuándo. Respeta el interruptor general de
// envío (apepe_envio_activo): apagado, va al buzón de la casa como prueba.
//
// Solo equipo de casa. body: { ticket_id, asunto, mensaje } -> { ok, a, ticket }
const SB = Deno.env.get("SUPABASE_URL")!;
const SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const PUB = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const RESEND = Deno.env.get("RESEND_API_KEY") ?? "";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const J = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const esc = (x: unknown) =>
  String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

const CASA: Record<string, { nombre: string; de: string; buzon: string; pie: string }> = {
  cdmx:   { nombre: "Casa Pepe CDMX", de: "Casa Pepe CDMX <recepcion.cdmx@casapepe.mx>", buzon: "hola.cdmx@casapepe.mx",
            pie: "República de Uruguay 86, Centro Histórico, Ciudad de México · WhatsApp +52 55 4470 0390" },
  puebla: { nombre: "Casa Pepe Puebla", de: "Casa Pepe Puebla <recepcion.puebla@casapepe.mx>", buzon: "hola.puebla@casapepe.mx",
            pie: "Avenida 3 Oriente 627, Centro Histórico, Puebla · WhatsApp +52 221 642 7790" },
};

const srv = (path: string, init: RequestInit = {}) =>
  fetch(`${SB}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: SRV, Authorization: `Bearer ${SRV}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });

async function quien(req: Request): Promise<{ equipo: boolean; email: string }> {
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!jwt || jwt === ANON || jwt === PUB || jwt.startsWith("sb_publishable_")) return { equipo: false, email: "" };
  const h = { apikey: ANON || PUB || SRV, Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" };
  const u = await fetch(`${SB}/auth/v1/user`, { headers: h }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!u?.email) return { equipo: false, email: "" };
  const eq = await fetch(`${SB}/rest/v1/rpc/es_equipo_casa`, { method: "POST", headers: h, body: "{}" })
    .then((r) => (r.ok ? r.json() : false)).catch(() => false);
  return { equipo: eq === true, email: String(u.email).toLowerCase() };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return J({ ok: false, error: "POST only" }, 405);
  const q = await quien(req);
  if (!q.equipo) return J({ ok: false, error: "Solo el equipo de casa puede mandar este correo." }, 403);
  if (!RESEND) return J({ ok: false, error: "Falta RESEND_API_KEY" }, 500);

  const b = await req.json().catch(() => ({}));
  const id = String(b.ticket_id || "");
  const asunto = String(b.asunto || "").trim().slice(0, 150);
  const mensaje = String(b.mensaje || "").trim().slice(0, 6000);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return J({ ok: false, error: "Falta la solicitud" }, 400);
  if (asunto.length < 3 || mensaje.length < 5) return J({ ok: false, error: "Faltan el asunto o el mensaje" }, 400);

  const r = await srv(`apepe_tickets?id=eq.${id}&select=*`);
  const t = r.ok ? (await r.json().catch(() => []))[0] : null;
  if (!t) return J({ ok: false, error: "No encuentro esa solicitud" }, 404);
  if (!t.huesped_email) return J({ ok: false, error: "Esta solicitud no tiene el correo del huésped." }, 422);

  const prop = /pue/i.test(String(t.property || "")) ? "puebla" : "cdmx";
  const casa = CASA[prop];
  const cfg = await srv("apepe_config?clave=eq.apepe_envio_activo&select=valor");
  const encendido = cfg.ok ? String(((await cfg.json().catch(() => []))[0] || {}).valor || "").toLowerCase() === "true" : false;
  const a = encendido ? String(t.huesped_email) : casa.buzon;

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1F1B16;max-width:600px">
${mensaje.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("\n")}
<p style="margin-top:24px;color:#6B6459;font-size:13px;border-top:1px solid #E2DCCF;padding-top:12px">${esc(casa.nombre)} · ${esc(casa.pie)}<br>
Puedes contestar a este correo: lo lee recepción.</p></div>`;

  const env = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: casa.de, to: [a], subject: encendido ? asunto : `[PRUEBA] ${asunto}`, html,
      text: mensaje, reply_to: `recepcion.${prop}@casapepe.mx` }),
  });
  if (!env.ok) return J({ ok: false, error: `No salió el correo (${env.status}): ${(await env.text()).slice(0, 180)}` }, 502);

  const linea = { role: "front", canal: "mail", content: mensaje, asunto, por: q.email, a, at: new Date().toISOString(),
    ...(encendido ? {} : { prueba: true }) };
  const conv = (Array.isArray(t.conversacion) ? t.conversacion : []).concat([linea]);
  const up = await srv(`apepe_tickets?id=eq.${id}`, {
    method: "PATCH", headers: { Prefer: "return=representation" },
    body: JSON.stringify({ conversacion: conv, visto_at: t.visto_at || new Date().toISOString() }),
  });
  const fila = up.ok ? (await up.json().catch(() => []))[0] : null;
  return J({ ok: true, a, prueba: !encendido, ticket: fila || { ...t, conversacion: conv } });
});
