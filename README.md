# DivD — Dividend Reinvestment App

DRIP calculator and community for high-yield weekly / monthly dividend ETFs. Target: https://www.divd.app on Cloudflare.

## Layout

| Path | What |
| --- | --- |
| `apps/web` | Next.js 16 app (calculator, ETF pages, admin shell) deployed to Cloudflare Workers with OpenNext. `admin.divd.app` is routed to `/admin` by `middleware.ts`. |
| `packages/drip-engine` | Framework-free TypeScript projection engine (DRIP vs no-DRIP, NAV erosion, contributions, dividend tax, weekly/monthly/yearly roll-ups). |
| `data/etfs.seed.json` | Seed fund data (23 daily / twice-weekly / weekly payers, prices as of 27 Nov 2026). Replaced by the live market-data feed later. |
| `scripts/build-etf-seed.py` | Regenerates the seed JSON from the research workbook. |

## Web app

```bash
npm install
npm run dev -w @divd/web          # http://localhost:3000
npm run preview -w @divd/web      # OpenNext build + local Workers runtime
npm run deploy -w @divd/web       # needs `wrangler login`
```

Before the first deploy: create the D1 database, KV namespace and R2 bucket, put their ids in `apps/web/wrangler.jsonc`, apply `apps/web/migrations`, and uncomment the custom-domain routes.

## Engine model

Ported from the owner's DRIP Calculator workbook. Each pay period:

1. price × NAV factor (from an annual price change, or a workbook-style per-period factor; < 1 means NAV erosion)
2. payout = price × (annual yield / periods per year), or a fixed $ per share
3. DRIP: payout after tax buys shares at that price; no-DRIP: payout is kept as cash
4. optional recurring contribution buys shares at that price

```bash
npm install
npm test
```

Projections are estimates, not investment advice.
