# Wildscape.ai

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

Root scripts delegate to the workspaces. `check` runs type checking, lint,
dependency checks and Lab coverage. The root `test` script includes Engine
and Lab tests. Browser tests live in Lab.

## Structure

`apps/lab` is the Next.js app; `apps/engine` is the modular-monolith backend.
The lab reaches the engine through its server-side BFF and imports no Supabase
package.

Folder layout, component contract, shared UI and tests live in
[`ARCHITECTURE.md`](./ARCHITECTURE.md); the design board is
[`architecture.excalidraw`](./architecture.excalidraw).

Within Lab, `src/components` owns features, `src/ui` holds generic primitives
and `src/lib` holds shared domain and data code. Shared API types live in
`packages/contracts`. Use type imports such as
`import type { SessionUser } from "@aquile/contracts/auth"`.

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

The product is **Wildscape.ai**. The lockup, the nav mark and the app icons
(`favicon.ico`, `icon-192.png`, `apple-icon.png`) are in
`apps/lab/public/brand`, declared through `metadata.icons` in
`apps/lab/src/app/layout.tsx`; `/favicon.ico` is rewritten there. The brand
colour is cyan (`--brand` in `apps/lab/src/app/globals.css`); anything filled
with it carries the dark `--brand-foreground` text.
