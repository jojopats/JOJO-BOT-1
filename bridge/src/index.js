export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": env.DASHBOARD_ORIGIN || "https://jojopats.github.io",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Max-Age": "86400"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const json = (data, status = 200) => Response.json(data, { status, headers: { ...cors, "Cache-Control": "no-store" } });
    if (url.pathname === "/health" && request.method === "GET") return json({ ok: true, service: "JOJO BOT bridge", mode: "read-only" });
    if (url.pathname === "/api/mt5/snapshot" && request.method === "POST") {
      if (!env.MT5_INGEST_KEY || request.headers.get("Authorization") !== `Bearer ${env.MT5_INGEST_KEY}`) return json({ error: "unauthorized" }, 401);
      let body;
      try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
      const balance = Number(body.balance), equity = Number(body.equity);
      const currency = String(body.currency || "").toUpperCase();
      if (!Number.isFinite(balance) || balance < 0 || !Number.isFinite(equity) || equity < 0 || !/^[A-Z]{3,8}$/.test(currency)) return json({ error: "invalid_account_data" }, 400);
      const payload = {
        balance, equity, currency,
        margin: Number.isFinite(Number(body.margin)) ? Number(body.margin) : null,
        free_margin: Number.isFinite(Number(body.free_margin)) ? Number(body.free_margin) : null,
        positions: Number.isInteger(body.positions) && body.positions >= 0 ? body.positions : 0,
        terminal_connected: body.terminal_connected === true,
        received_at: new Date().toISOString()
      };
      await env.DB.prepare(`INSERT INTO account_snapshot (id, balance, equity, currency, margin, free_margin, positions, terminal_connected, received_at)
        VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET balance=excluded.balance, equity=excluded.equity, currency=excluded.currency,
        margin=excluded.margin, free_margin=excluded.free_margin, positions=excluded.positions,
        terminal_connected=excluded.terminal_connected, received_at=excluded.received_at`)
        .bind(payload.balance, payload.equity, payload.currency, payload.margin, payload.free_margin, payload.positions, payload.terminal_connected ? 1 : 0, payload.received_at).run();
      return json({ ok: true, received_at: payload.received_at });
    }
    if (url.pathname === "/api/account" && request.method === "GET") {
      if (!env.DASHBOARD_READ_KEY || request.headers.get("Authorization") !== `Bearer ${env.DASHBOARD_READ_KEY}`) return json({ error: "unauthorized" }, 401);
      const row = await env.DB.prepare("SELECT balance, equity, currency, margin, free_margin, positions, terminal_connected, received_at FROM account_snapshot WHERE id=1").first();
      if (!row) return json({ connected: false, message: "Waiting for first MT5 update" });
      const age = Date.now() - Date.parse(row.received_at);
      return json({ connected: Boolean(row.terminal_connected) && age < 120000, stale: age >= 120000, ...row });
    }
    return json({ error: "not_found" }, 404);
  }
};