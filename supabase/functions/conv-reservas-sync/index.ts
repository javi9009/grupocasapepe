// conv-reservas-sync — copia las reservas de Cloudbeds (con el correo del huésped) a conv_reservas.
// Solo cron: cabecera x-cron con el pase guardado en apepe_config.
const SB = Deno.env.get("SUPABASE_URL")!;
const SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const HS = { apikey: SRV, Authorization: `Bearer ${SRV}`, "Content-Type": "application/json" };
const CB = "https://hotels.cloudbeds.com/api/v1.2";
const PROPS: Record<string, { keyEnv: string; id?: string; idEnv?: string }> = {
  cdmx: { keyEnv: "CLOUDBEDS_API_KEY", id: "10668" },
  puebla: { keyEnv: "CLOUDBEDS_API_KEY_PUEBLA", idEnv: "CLOUDBEDS_PROPERTY_ID_PUEBLA" },
};
const iso = (d: Date) => d.toISOString().slice(0, 10);

Deno.serve(async (req) => {
  const pase = await fetch(`${SB}/rest/v1/apepe_config?clave=eq.apepe_cron_pase&select=valor`, { headers: HS }).then((r) => r.json()).catch(() => []);
  if (!(Array.isArray(pase) && pase[0]?.valor && req.headers.get("x-cron") === String(pase[0].valor))) return new Response("no", { status: 403 });
  const body = await req.json().catch(() => ({}));
  const atras = Number(body.atras ?? 45), adelante = Number(body.adelante ?? 180);
  const hoy = new Date(); hoy.setUTCHours(12, 0, 0, 0);
  const desde = iso(new Date(hoy.getTime() - atras * 86400000)), hasta = iso(new Date(hoy.getTime() + adelante * 86400000));
  const res: Record<string, unknown> = {};
  let muestra: unknown = null;
  for (const sede of Object.keys(PROPS)) {
    if (body.sede && body.sede !== sede) continue;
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
      if (!muestra && body.muestra) muestra = Object.keys(data[0]);
      const filas = data.map((x: any) => {
        const gl = x.guestList && typeof x.guestList === "object" ? Object.values(x.guestList) as any[] : [];
        const pr = gl.find((g: any) => g?.isMainGuest) || gl[0] || {};
        const email = String(x.guestEmail || x.email || pr.guestEmail || "").trim().toLowerCase();
        const ok = email && email !== "n/a" && email.includes("@");
        if (ok) conMail++;
        return { sede, reservation_id: String(x.reservationID), email: ok ? email : null, nombre: x.guestName || "", checkin: x.startDate || null, checkout: x.endDate || null, estado: String(x.status || ""), fuente: x.sourceName || "", updated_at: new Date().toISOString() };
      }).filter((f: any) => f.checkin && f.checkout);
      n += filas.length;
      if (filas.length) await fetch(`${SB}/rest/v1/conv_reservas?on_conflict=sede,reservation_id`, { method: "POST", headers: { ...HS, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(filas) });
      if (data.length < 100) break;
      page++;
    }
    res[sede] = { reservas: n, con_correo: conMail };
  }
  return Response.json({ ok: true, ...res, muestra });
});

