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

1. Pause new submissions, drain the old queue and stop old workers. Legacy
   Runware requests did not persist their task IDs and cannot be resumed safely.
2. Apply all pending migrations, including the December 4 compatibility file
   for fresh databases. Run `npm run catalog:sync` with the new Engine. The public catalog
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
variable or derives it from `R2_STATIC_PUBLIC_URL`. Local builds without a host
use the engine for media. Reseeding the database alone does not change built
pages. The engine remains authoritative for user data and billing.

## Brand

The product is **Aquile.ai**. The canonical 1024px eagle is
`icon-improved.webp`; the horizontal lockup (`aquile-logo.svg`), the nav mark
(`aquile-mark.svg`) and the app icons (`favicon.svg`, `favicon.ico`,
`icon-192.png`, `icon-512.png`, `apple-icon.png`) are in
`apps/lab/public/brand`, declared through `metadata.icons` in
`apps/lab/src/app/layout.tsx`; `/favicon.ico` is rewritten there. The share image
is `apps/lab/public/images/social.png`. The SVG marks, lockup and favicon embed
smaller copies of the eagle, so regenerate them with `icon-improved.webp` when
the art changes. The eagle uses a cyan rim and focused white eyes with a cyan
glow. On hover and keyboard focus the nav mark cross-fades to
`aquile-mark-dark-eyes.svg`, which darkens the eyes to the body color. Keep
`aquile-mark-glow.svg` and `aquile-mark.svg` identical. The favicon crops
slightly inside the canonical square so the eagle fills the tab tile, and it
strengthens the rim and eyes at 32px and below. The entire wordmark is solid
white. The brand cyan is `#00ECFF` (`--color-brand` in
`apps/lab/src/app/globals.css`). Use `text-brand-foreground` on cyan fills.

The web manifest uses a separate opaque maskable icon with padding for launcher
crops. At small sizes, the SVG and ICO favicons use a brightened, sharpened copy
of the eagle.
