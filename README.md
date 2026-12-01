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

## Accounts and payments

Sign-in is [Better Auth](https://www.better-auth.com) on D1: email links (sent with Resend) and Google. Stripe handles Pro through Better Auth's Stripe plugin. Settings live in `apps/web/lib/auth-config.ts`.

Local dev: copy `apps/web/.dev.vars.example` to `apps/web/.dev.vars`, then `npx wrangler d1 migrations apply divd --local` from `apps/web`. With no `RESEND_API_KEY`, sign-in links are printed in the dev server log.

One-time production setup:

1. **Database:** `npx wrangler d1 migrations apply divd --remote`.
2. **Auth secret:** `npx wrangler secret put BETTER_AUTH_SECRET` (any 32+ random characters, e.g. `openssl rand -hex 32`).
3. **Email links:** add and verify `divd.app` in Resend, then `wrangler secret put RESEND_API_KEY`. The sender is `EMAIL_FROM` in `wrangler.jsonc`.
4. **Google:** in Google Cloud Console create an OAuth client (Web). Redirect URI: `https://www.divd.app/api/auth/callback/google`. Put the client id in `GOOGLE_CLIENT_ID` in `wrangler.jsonc` and `wrangler secret put GOOGLE_CLIENT_SECRET`. The Google button appears only when both are set.
5. **Stripe:** create a product "DivD Pro" with two recurring prices, using lookup keys `divd_pro_monthly` ($7.99/month) and `divd_pro_yearly` ($69/year). Add a webhook endpoint `https://www.divd.app/api/auth/stripe/webhook` for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`. Turn on the Customer Portal (Settings, Billing, Customer portal). Then `wrangler secret put STRIPE_SECRET_KEY` and `wrangler secret put STRIPE_WEBHOOK_SECRET`.
6. **Admin:** `wrangler secret put SUPERADMIN_EMAILS` with the owner's email (comma-separate for more). Those accounts get Pro and admin.divd.app.

Tiers: signed out sees ads; a free account keeps 1 portfolio and sees fewer ads; Pro keeps 10, sees risk scores and no ads. Risk scores are never sent to the browser for non-Pro viewers.

If the auth plugins change, regenerate the schema with `npx tsx scripts/auth-schema.mts` (from `apps/web`) and add the difference as a new migration.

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
