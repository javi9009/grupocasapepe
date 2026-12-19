// conv-portal — lo que la pantalla de Conversaciones necesita del servidor.
//   accion 'leer'           : el texto completo de un correo (equipo).
//   accion 'responder'      : contesta un correo desde el buzón por el que entró (equipo con permiso de editar).
//   accion 'sync_reservas'  : copia las reservas de Cloudbeds a conv_reservas (solo cron, cabecera x-cron).
const SB = Deno.env.get("SUPABASE_URL")!;
const SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const HS = { apikey: SRV, Authorization: `Bearer ${SRV}`, "Content-Type": "application/json" };
const CB = "https://hotels.cloudbeds.com/api/v1.2";
const BUZONES = ["recepcion.cdmx@casapepe.mx", "recepcion.puebla@casapepe.mx", "hola.cdmx@casapepe.mx", "hola.puebla@casapepe.mx", "experience.cdmx@casapepe.mx", "experience.puebla@casapepe.mx", "ecommerce@casapepe.mx"];
const PROPS: Record<string, { keyEnv: string; id?: string; idEnv?: string }> = {
  cdmx: { keyEnv: "CLOUDBEDS_API_KEY", id: "10668" },
  puebla: { keyEnv: "CLOUDBEDS_API_KEY_PUEBLA", idEnv: "CLOUDBEDS_PROPERTY_ID_PUEBLA" },
};
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-cron", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const J = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const iso = (d: Date) => d.toISOString().slice(0, 10);

function b64url(buf: ArrayBuffer | Uint8Array | string): string {
  const bytes = typeof buf === "string" ? new TextEncoder().encode(buf) : buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = ""; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function deB64url(s: string): string {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder("utf-8").decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
async function tokenGmail(sub: string, scope: string): Promise<string> {
  const sa = JSON.parse(Deno.env.get("GOOGLE_SA_CORREO") || "{}");
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({ iss: sa.client_email, sub, scope, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 900 }));
  const pem = String(sa.private_key).replace(/-----[A-Z ]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(head + "." + claim));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + head + "." + claim + "." + b64url(sig) });
  const j = await r.json();
  if (!r.ok) throw new Error("token: " + (j.error_description || j.error));
  return j.access_token;
}

async function quien(req: Request): Promise<{ equipo: boolean; email: string }> {
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!jwt || jwt === ANON || jwt.startsWith("sb_publishable_")) return { equipo: false, email: "" };
  const u = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: ANON || SRV, Authorization: `Bearer ${jwt}` } }).then((r) => r.ok ? r.json() : null).catch(() => null);
  if (!u?.email) return { equipo: false, email: "" };
  const eq = await fetch(`${SB}/rest/v1/rpc/es_equipo_casa`, { method: "POST", headers: { apikey: ANON || SRV, Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" }, body: "{}" }).then((r) => r.ok ? r.json() : false).catch(() => false);
  return { equipo: eq === true, email: String(u.email).toLowerCase() };
}

function textoDe(payload: any): string {
  let plano = "", html = "";
  const walk = (p: any) => {
    if (!p) return;
    const mt = String(p.mimeType || "");
    if (p.body?.data && !p.filename) {
      if (mt === "text/plain" && !plano) plano = deB64url(p.body.data);
      else if (mt === "text/html" && !html) html = deB64url(p.body.data);
    }
    for (const c of (p.parts || [])) walk(c);
  };
  walk(payload);
  if (plano.trim()) return plano;
  return html.replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|tr|li|h\d)>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, "\n\n").trim();
}
const adjuntosDe = (payload: any): string[] => { const a: string[] = []; const w = (p: any) => { if (!p) return; if (p.filename) a.push(p.filename); for (const c of (p.parts || [])) w(c); }; w(payload); return a; };
const q2047 = (s: string) => /^[\x20-\x7e]*$/.test(s) ? s : "=?UTF-8?B?" + btoa(String.fromCharCode(...new TextEncoder().encode(s))) + "?=";

async function mensaje(id: string) {
  const r = await fetch(`${SB}/rest/v1/conv_mensajes?id=eq.${encodeURIComponent(id)}&select=id,canal,buzon,ext_id,ext_hilo,direccion,de_email,de_nombre,para,asunto,tipo,property`, { headers: HS }).then((x) => x.json()).catch(() => []);
  return Array.isArray(r) ? r[0] : null;
}

async function syncReservas() {
  const hoy = new Date(); hoy.setUTCHours(12, 0, 0, 0);
  const desde = iso(new Date(hoy.getTime() - 60 * 86400000)), hasta = iso(new Date(hoy.getTime() + 180 * 86400000));
  const res: Record<string, unknown> = {};
  for (const sede of Object.keys(PROPS)) {
    const cfg = PROPS[sede]; const key = Deno.env.get(cfg.keyEnv); const pid = cfg.id ?? Deno.env.get(cfg.idEnv ?? "");
    if (!key || !pid) { res[sede] = "sin llave"; continue; }
    let page = 1, n = 0, conMail = 0;
    while (page <= 80) {
      const u = new URL(`${CB}/getReservations`);
      u.searchParams.set("propertyID", pid); u.searchParams.set("checkInFrom", desde); u.searchParams.set("checkInTo", hasta);
      u.searchParams.set("pageSize", "100"); u.searchParams.set("pageNumber", String(page)); u.searchParams.set("includeGuestsDetails", "true");
      const j = await fetch(u.toString(), { headers: { Authorization: `Bearer ${key}` } }).then((r) => r.json()).catch(() => ({}));
      const data = Array.isArray(j.data) ? j.data : [];
      if (!data.length) break;
      const filas = data.map((x: any) => {
        const gl = x.guestList && typeof x.guestList === "object" ? Object.values(x.guestList) as any[] : [];
        const pr = gl.find((g: any) => g?.isMainGuest) || gl[0] || {};
        const email = String(x.guestEmail || x.email || pr.guestEmail || "").trim().toLowerCase();
        if (email) conMail++;
        return { sede, reservation_id: String(x.reservationID), email: email && email !== "n/a" ? email : null, nombre: x.guestName || "", checkin: x.startDate || null, checkout: x.endDate || null, estado: String(x.status || ""), fuente: x.sourceName || "", updated_at: new Date().toISOString() };
      }).filter((f: any) => f.checkin && f.checkout);
      n += filas.length;
      if (filas.length) await fetch(`${SB}/rest/v1/conv_reservas?on_conflict=sede,reservation_id`, { method: "POST", headers: { ...HS, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(filas) });
      if (data.length < 100) break;
      page++;
    }
    res[sede] = { reservas: n, con_correo: conMail };
  }
  return res;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const body = await req.json().catch(() => ({}));
  const accion = String(body.accion || "");
  try {
    if (accion === "sync_reservas") {
      const pase = await fetch(`${SB}/rest/v1/apepe_config?clave=eq.apepe_cron_pase&select=valor`, { headers: HS }).then((r) => r.json()).catch(() => []);
      const ok = Array.isArray(pase) && pase[0]?.valor && req.headers.get("x-cron") === String(pase[0].valor);
      if (!ok) return J({ ok: false, error: "no autorizado" }, 403);
      return J({ ok: true, ...(await syncReservas()) });
    }
    const q = await quien(req);
    if (!q.equipo) return J({ ok: false, error: "no autorizado" }, 403);
    const m = await mensaje(String(body.id || ""));
    if (!m || m.canal !== "mail" || !BUZONES.includes(m.buzon)) return J({ ok: false, error: "mensaje no encontrado" }, 404);

    if (accion === "leer") {
      const tk = await tokenGmail(m.buzon, "https://www.googleapis.com/auth/gmail.readonly");
      const g = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.ext_id}?format=full`, { headers: { Authorization: `Bearer ${tk}` } }).then((r) => r.json());
      if (g.error) return J({ ok: false, error: "Gmail: " + g.error.message });
      return J({ ok: true, texto: textoDe(g.payload).slice(0, 60000), adjuntos: adjuntosDe(g.payload) });
    }

    if (accion === "responder") {
      const texto = String(body.texto || "").trim();
      if (texto.length < 2) return J({ ok: false, error: "Escribe la respuesta." });
      const nivel = await fetch(`${SB}/rest/v1/rpc/permiso_efectivo`, { method: "POST", headers: HS, body: JSON.stringify({ p_email: q.email, p_pagina: "PAG-HUE-CONVERSACIONES" }) }).then((r) => r.json()).catch(() => "none");
      if (nivel !== "editar") return J({ ok: false, error: "Tu usuario puede leer las conversaciones, pero no contestar." }, 403);
      if (m.direccion !== "in" || !m.de_email) return J({ ok: false, error: "Solo se puede contestar a un mensaje recibido." });
      const tkR = await tokenGmail(m.buzon, "https://www.googleapis.com/auth/gmail.readonly");
      const meta = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.ext_id}?format=metadata&metadataHeaders=Message-ID&metadataHeaders=References&metadataHeaders=Reply-To&metadataHeaders=Subject`, { headers: { Authorization: `Bearer ${tkR}` } }).then((r) => r.json());
      const hd: Record<string, string> = {}; for (const h of (meta.payload?.headers || [])) hd[String(h.name).toLowerCase()] = h.value;
      const para = (hd["reply-to"] || m.de_email).replace(/[\r\n]/g, "");
      let asunto = String(hd["subject"] || m.asunto || "").replace(/[\r\n]/g, " ");
      if (!/^re:/i.test(asunto)) asunto = "Re: " + asunto;
      const lineas = [
        `From: Casa Pepe <${m.buzon}>`, `To: ${para}`, `Subject: ${q2047(asunto)}`,
        hd["message-id"] ? `In-Reply-To: ${hd["message-id"]}` : "", hd["message-id"] ? `References: ${((hd["references"] || "") + " " + hd["message-id"]).trim()}` : "",
        "MIME-Version: 1.0", 'Content-Type: text/plain; charset="UTF-8"', "Content-Transfer-Encoding: base64", "",
        btoa(String.fromCharCode(...new TextEncoder().encode(texto))).replace(/(.{76})/g, "$1\r\n"),
      ].filter((l, i) => l !== "" || i >= 8);
      const tkS = await tokenGmail(m.buzon, "https://www.googleapis.com/auth/gmail.send");
      const env = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", { method: "POST", headers: { Authorization: `Bearer ${tkS}`, "Content-Type": "application/json" }, body: JSON.stringify({ raw: b64url(lineas.join("\r\n")), threadId: m.ext_hilo }) }).then((r) => r.json());
      if (env.error || !env.id) return J({ ok: false, error: "No se pudo enviar: " + (env.error?.message || "sin respuesta de Gmail") });
      await fetch(`${SB}/rest/v1/conv_mensajes?on_conflict=canal,buzon,ext_id`, { method: "POST", headers: { ...HS, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify([{ canal: "mail", buzon: m.buzon, ext_id: env.id, ext_hilo: env.threadId || m.ext_hilo, direccion: "out", de_email: m.buzon, de_nombre: "Casa Pepe", para, asunto, texto: texto.slice(0, 2000), fecha: new Date().toISOString(), tipo: m.tipo, property: m.property, estado: "abierto", etiquetas: ["conv:" + q.email] }]) });
      return J({ ok: true, enviado_a: para });
    }
    return J({ ok: false, error: "acción desconocida" }, 400);
  } catch (e) {
    return J({ ok: false, error: String((e as Error).message || e) }, 500);
  }
});
