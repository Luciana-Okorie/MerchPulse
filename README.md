# MerchPulse

MerchPulse is a full-stack e-commerce financial intelligence **demo**. It includes a 12-month synthetic P&L, product profitability, monthly charts, CSV/PDF report exports, a simple forecast, simulated integration controls, and a Claude-backed financial assistant with an offline fallback.

> The dashboard uses generated sample data. Store connections are simulated. Do not enter real customer, payment, or financial data.

## Requirements

- Node.js 22.12+
- npm
- Docker Desktop (optional, for PostgreSQL)
- An Anthropic API key (optional; without one, the assistant uses offline demo answers)

## Run locally

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The dashboard is immediately available with clearly labelled demonstration data; no account or external connection is required.

The AI assistant works offline when `ANTHROPIC_API_KEY` is blank. To use Claude, add the key to `.env`. The key is read only by the server API route and must never be prefixed with `NEXT_PUBLIC_`. `ANTHROPIC_MODEL` can be set to a model available to your Anthropic account.

## Data and reports

- The monthly statement is calculated deterministically in `src/lib/finance.ts`: net sales = gross revenue − discounts − refunds; net profit = gross profit − shipping − transaction fees − advertising − operating expenses.
- Dashboard month selection updates the statement and expense chart.
- Export report downloads all 12 months as CSV. The P&L view can also export the selected month as a PDF.
- Product metrics and the forecast are synthetic. Conservative, base, and upside forecast assumptions are visible in the UI; the cash-flow figure is a profit proxy and excludes working-capital timing, tax, and capital expenditure.
- Integration controls are simulations only; they do not connect to Shopify, WooCommerce, Amazon, Stripe, Meta Ads, or Google Ads.
- CSV files are preview-validated for required columns, invalid rows, duplicates, and net amount. The preview is not persisted or imported into the dashboard.

## PostgreSQL and Prisma schema

The repository includes an organization-scoped Prisma schema and repeatable seed script for local prototyping. **The demo dashboard currently reads its generated fixture data directly, not from PostgreSQL.** The schema and seed are a starting point for connecting persisted records; user authentication, organization membership enforcement, migrations, and audit-log writes are not wired into the demo UI.

Start PostgreSQL and initialize its schema:

```powershell
docker compose up -d db
npm run db:generate
npm run db:migrate
npm run db:seed
```

Seed operations use upserts and are safe to rerun. The seed contains synthetic figures only.

## Validation

```powershell
npm test
npm run lint
npm run build
```

## Docker

Build and run the web container:

```powershell
docker build -t merchpulse .
docker run --env-file .env -p 3000:3000 merchpulse
```

The Compose file starts PostgreSQL only. For a local full stack, start the database, run the Prisma commands above, then run the Next.js app on the host. Configure `DATABASE_URL` for the database address reachable from the app container if running both in Docker.

## Vercel deployment

1. Import the project folder into a Git provider and create a Vercel project.
2. Set the project root to this folder and use the default Next.js build settings.
3. No environment variables or PostgreSQL service are required to build or run the public demo. The install step generates Prisma Client without connecting to a database, and the dashboard uses synthetic data.
4. Optionally configure `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` in Vercel Project Settings → Environment Variables to enable Claude; without the API key, the assistant uses offline demo answers. Do not expose the API key as a public variable.
5. Configure `DATABASE_URL` only if you intend to run Prisma database commands against a PostgreSQL service. Run `npm run db:deploy` to apply the included schema migration; the current demo UI does not query the database.
6. Deploy. Verify `/` and `/api/assistant` in the deployment. Keep the offline mode available if no API key is configured.

## Security and production limitations

This is a client demo, not a production-ready financial system. It has no real authentication, authorization, tenant enforcement, live e-commerce adapters, persistent dashboard data, completed CSV import, audit-event pipeline, or financial data retention controls. Add these, plus rate limiting, robust import reconciliation, secrets management, and security testing before using real business data. API secrets are server-side; assistant requests are validated and grounded in a deterministic fixture.
