# Aquile.ai

A dark-studio generative media interface. Generate cinematic video and stills
from a prompt, pay as you go, and keep every frame.

This is an npm-workspace monorepo. `apps/lab` is the Next.js App Router
frontend; its pages read the engine on the server. `apps/engine` is the
modular-monolith backend.

Start with [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the repository shape and
rules, [`ROADMAP.md`](./ROADMAP.md) for remaining work,
[`architecture.excalidraw`](./architecture.excalidraw) for the product design,
and [`AGENTS.md`](./AGENTS.md) for agent workflow.

## Run

```bash
npm install
npm run dev          # studio at http://localhost:3000
npm run dev:engine   # engine API at http://localhost:4000
npm run dev:worker   # generation worker (required for jobs to finish)
npm run build
npm run start -- -p 3131
```

Copy each app's `.env.example` to its local env file and fill in what you need.
The demo UI browses without configuration; sign-in needs the engine and its
Supabase project. Supabase lives only in the engine: the browser never sees its
URL or key. Generations are processed by the worker, so keep `dev:worker`
running alongside the API or jobs stay queued.

Development can use local Supabase or the shared hosted project. Set
`SUPABASE_URL` and `DATABASE_URL` to the same project. No extra project
reference is required. With a shared database, migrations affect both
environments. Workers, generation retry keys, private media and balances are scoped by deployment.
Accounts and public media are shared. For local sign-in without
starting the fake worker, use `docker compose up lab engine`. Compose also
runs the migration service unless you pass `--no-deps`.

Use Paddle
sandbox credentials for development and set `AQUILE_ENV=development` in Lab
when testing a production build locally.

Development uses the fake provider with a five-second default render. Add a
marker to a development prompt to test a specific outcome. Use `[fail]`,
`[invalid-output]` or `[unauthorized]` for terminal errors, `[slow]` for a
longer render, and `[retry]`, `[timeout]`, `[rate-limit]`, `[expired-url]`
or `[lost-response]` to test retrieval after a retry. The worker still uses
the configured ledger and media storage. Production always uses Runware.

Engine owns the reviewed catalog in `apps/engine/src/modules/catalog/models.json`
and the private USD rate card in `apps/engine/src/shared/pricing.json`. Keep
provider rates in their original units. For a matching unit, select the
zero-based `baseRateIndex` and apply the model, category, then default markup
multiplier (first defined wins). A fixed selling price in integer USD micros
replaces that calculation, including for incompatible units. Existing
resolution, audio, quantity and discount rules apply afterwards. Bump the
edited file's UTC updatedAt. Review provider changes logged by catalog sync.
The sync does not publish new settings or change customer prices.

Run `npm run catalog:snapshot` offline and commit the generated public Lab
models.json with the Engine files. `npm run catalog:check` checks parity in CI.
Ship Lab, Engine and workers together. Lab reads prices and settings locally. Studio checks active slugs on mount, on tab return and every minute while visible. Engine rechecks availability before a new payment hold. Keep a stable slug, provider key
and public UUID, and provision matching database rows before release.
Historical jobs retain their accepted quotes.

### Database

The engine owns the schema. Migrations live in
`apps/engine/src/infra/supabase/migrations` and run against
`DATABASE_URL` from `apps/engine/.env`.

```bash
npm run db:migrate    # apply pending migrations
```

Applied files are recorded in `public.schema_migrations`, so `db:migrate` is
safe to re-run. Migrations are forward-only: add a new file rather than editing
one that has already been applied.

### Upgrading checkout and generation recovery

1. Pause submissions, drain jobs and stop writers in both deployments. Review
   pending Paddle orders before switching. New credits require the current fee
   version and external tax pricing. Reconcile any unversioned orders first.
   Inventory owner files without a deployment prefix. Copy them under the
   correct prefix, verify the copies and update their database references
   before rollout. The API and cleanup workers skip unprefixed private files.
2. Apply all pending migrations. Run `npm run catalog:sync` with the new Engine. The public catalog
   needs no key. Set `RUNWARE_API_KEY` for real generation. Verify the expected models in `/api/v1/offerings` before
   reopening submissions. Runware models stay unavailable until synced. Audio pricing follows the configured unit. Speech quotes use textUnits
   (Unicode code points or UTF-8 bytes). Generation recalculates this from
   the trimmed text. Fixed music outputs cost one render each, and timed
   audio costs the selected number of seconds.
3. Start the new API, worker and Lab. Check that Supabase redirects preserve
   `/api/auth/callback?attempt=…`. Set Lab's `PADDLE_CLIENT_TOKEN` and
   `PADDLE_ENVIRONMENT` to match the Engine. Paddle's default payment link is
   `/settings/billing`; subscribe `/api/billing/webhooks/paddle` to
   `transaction.completed`, `adjustment.created` and `adjustment.updated`.
4. Compare historical credits and reversals with Paddle. Replay missing
   deliveries after the upgrade. Review previously refunded rows manually:
   the old ledger did not retain adjustment IDs or partial refund amounts,
   so the migration preserves their previous reversal instead of guessing.

Root scripts delegate to the workspaces. `check` runs type checking, lint,
dependency checks and Lab coverage. The root `test` script includes Engine
and Lab tests. Browser tests live in Lab.

Set `GENERATION_CONCURRENCY` to the maximum simultaneous renders per worker
(default 3, range 1–32). Size it for provider limits and available memory.
Apply migrations before starting the new API and workers. Upgrade Lab and
Engine together because pagination cursors and status responses changed.
Refresh open tabs after upgrading.

Run the database integration test with Docker available. It starts an isolated
PostgreSQL instance and discards the synthetic records on exit.

```bash
TEST_POSTGRES=1 npm run test -w @aquile/engine -- postgres.test.ts
```

## Public content

In `packages/site-content`, edit `pages/` for page entries, `navigation/`
for menus and links, `assets/` for storage keys and `showcase.ts` for
reusable gallery items. When adding
media, publish the objects before deploying the new frontend. The engine seed
checks existing objects when local media is absent. Keep old object keys
available for previously deployed builds and use new keys for replacements.

Set `STATIC_ASSETS_HOST` to the public media hostname without a protocol or
path and rebuild Lab to prerender public content. Production CI uses that
variable or derives it from `R2_STATIC_PUBLIC_URL`. Without an override, Lab uses the public Aquile media bucket.
The packaged catalog is the only source for public page entries. The engine remains authoritative for user data and billing.

## Brand

The product is **Aquile.ai**. The source eagle is
`apps/lab/public/brand/quile-icon-up-to-data.png`. Keep its square proportions.
The interface pairs the transparent `aquile-mark.webp` with the vector
`aquile-wordmark.svg`. Use the same artwork for the promotional banner
and the 1200×630 social preview in `apps/lab/public/images/social.png`.

The layout declares the multi-size ICO favicon and Apple touch icon.
The web manifest includes 192px and 512px PNGs and a padded maskable icon.
The root favicon URL rewrites to `/brand/favicon.ico`.

The brand cyan is `#00ECFF` (`--color-brand` in
`apps/lab/src/app/globals.css`). Use `text-brand-foreground` on cyan fills.

### Queue rollout and recovery

Install FFmpeg including ffprobe on hosts running Engine outside Docker.
Rebuild both Engine images for the new dependencies. Before the dispatch
migration, back up PostgreSQL, stop submissions and drain jobs in both
environments. Review historical sandbox credits and test generations.
The migration assigns existing transactions and generations to production.
It leaves historical Paddle checkouts out of automatic reconciliation.

Generation uses pg-boss for every deployment. Before upgrading an existing
database, pause submissions and drain queued and running jobs with the current
worker. Stop both processes, apply migrations, and ensure the database role
can create and use the deployment's pg-boss schema. Budget three additional
connections per process. Start API and worker together and check
`/health/ready` and `/health/worker` before enabling traffic. Never resubmit
a job with uncertain provider acceptance.

Each deployment uses its own pg-boss schema. Exclusive recurring queues
run generation recovery and checkout recovery every minute, upload cleanup
every 15 minutes, receipt expiry hourly and ledger audits daily. Production
also syncs the catalog every six hours. The worker reports health every
15 seconds. Only the worker schedules jobs.

Private media keys begin with `development/` or `production/`. New pending checkouts become eligible for recovery after five minutes.
The worker checks ten at a time each minute, retries after fifteen minutes
and stops checking after seven days. Review older unpaid orders manually.

The optional production Compose profile `alerts` requires
`TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`. It checks API and worker health
every 15 seconds and reports three consecutive failures and recovery.
Run the monitor on a separate host for coverage of host failures. Set
`ENGINE_ORIGIN` to the reachable Engine address when running it separately.
No credentials or payment data belong in alert messages.

### Isolated verification

Run `npm run test:e2e -w @aquile/lab -- session.e2e.ts --workers=1` after
installing Chromium with `npm run test:e2e:install -w @aquile/lab`. The tests
simulate session responses in two browser tabs. Use a checkout without live
credentials. Local generation tests require FFmpeg and ffprobe. Install
`cwebp` if FFmpeg lacks the libwebp encoder.

With Paddle test credentials in `apps/engine/.env`, run
`npm run test:paddle-checkout -w @aquile/engine` to create one new synthetic
USD 5 draft plus the processing fee. The script checks the saved line items,
amount, user reference, fee version and checkout URL. It never pays the draft
or credits an account. Test payment completion and webhook delivery separately
against isolated infrastructure.

## Connect an MCP client

Open `/mcp` for setup instructions. The stateless Streamable HTTP endpoint
at `/api/mcp` supports `list_models` and `quote` without a login. Use HTTPS
outside localhost. Set `SITE_URL` to the public origin.

To enable account tools, generate a 32-byte key with `openssl rand -hex 32`.
Set it as `MCP_GRANT_KEY` in Lab's local environment or the production GitHub
environment secrets. Use a different key per environment and the same key on
all replicas within one environment. Rotating it invalidates all issued grants.

Signed-in users can create a short-lived bearer key at `/mcp`. Send it in the
`Authorization` header as `Bearer <key>`. The endpoint ignores browser cookies.
Keys grant balance and generation lookup, including signed asset links, for
up to 15 minutes, limited by the underlying session token's lifetime. A positive
spending limit also authorizes one generation. The engine enforces its price
ceiling and uses the same idempotency key for every submission under that grant.
A new job needs a new grant. Do not log keys or store them in shared client
configuration. Clients without custom authorization headers can use public tools.
