# JOJO BOT Cloudflare bridge (read-only)

This Worker is the secure API foundation for MT5 account telemetry. It does not place, modify, or close trades.

## Endpoints
- GET /health — public service health.
- POST /api/mt5/snapshot — MT5/EA sends a snapshot using Authorization: Bearer <MT5_INGEST_KEY>.
- GET /api/account — dashboard reads the latest snapshot using Authorization: Bearer <DASHBOARD_READ_KEY>.

The dashboard read key must be entered by the owner in the dashboard at runtime; never put either key in source code, GitHub, a screenshot, or a public message. The current website has not yet been wired to these endpoints.

## Cloudflare setup
1. Create a Cloudflare account and open Workers & Pages.
2. Create a D1 database named jojo-bot-bridge.
3. Copy its database ID into wrangler.toml.
4. From a computer with Node.js and Wrangler installed, run:
   - npm install -g wrangler
   - wrangler login
   - wrangler d1 execute jojo-bot-bridge --remote --file= schema.sql
   - wrangler secret put MT5_INGEST_KEY
   - wrangler secret put DASHBOARD_READ_KEY
   - wrangler deploy
5. Keep both keys private. Use long random values (at least 32 bytes). Do not use the same value for both.
6. Configure the EA to POST JSON snapshots to /api/mt5/snapshot over HTTPS. Only send account telemetry; never send the trading password.

## Snapshot JSON
{
  "balance": 10.00,
  "equity": 10.00,
  "currency": "USD",
  "margin": 0.00,
  "free_margin": 10.00,
  "positions": 0,
  "terminal_connected": true
}

## Important
- /api/account requires the dashboard read key. Do not remove that authentication.
- A snapshot is considered connected only while its last update is under 120 seconds old.
- The GitHub Pages site is static. A bridge URL and owner-supplied read key are still needed before the dashboard can display live data.
- The MT5 EA sender and dashboard polling integration are separate next steps and must be tested on an MT5 terminal. MT5 Android cannot run Expert Advisors.
- This starter is not audited for production use. Keep it read-only and use demo trading while testing.
