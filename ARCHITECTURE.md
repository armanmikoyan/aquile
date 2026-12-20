# Wildscape.ai architecture

Wildscape.ai is a generative media product. Its system design — requirements,
entities, API, data flow, services and deep dives — is on the design board,
[`architecture.excalidraw`](./architecture.excalidraw). This document describes
the repository that implements it: the parts it is made of, what each part owns,
and the conventions that keep them consistent.

## Parts

Wildscape.ai uses npm workspaces for two apps and two shared packages.

- **Engine** (`apps/engine`) — the backend. An Express service and its worker:
  validation, pricing, persistence, jobs, outcomes and authentication. It is
  the only part that talks to Supabase.
- **Lab** (`apps/lab`) — the frontend. A Next.js app for the browser and the
  server that renders it: rendering, interaction and client state. It imports
  no Supabase package and holds no Supabase key.

- **Contracts** (`packages/contracts`) provides type-only exports for shared
  auth, billing, catalog, generation, media and pricing payloads. Keep
  database rows, provider cost details and view models in the owning app.
- **Site content** (`packages/site-content`) holds typed public content for
  Lab and the engine seed. Its page entries, navigation and asset metadata
  live in separate folders. The package validates references on import.

Consumers declare each workspace dependency and import its public package
name. Applications communicate over HTTP. The shared packages cannot import
either application.

## Engine

`apps/engine` is a modular monolith: one deployable, divided into modules by
business domain. A module owns one area of behaviour, the data behind it, and
the public interface other modules use to reach it. `app.ts` builds the app and
mounts every module, `main.ts` serves HTTP, `worker.ts` runs background jobs
including the scheduled catalog sync, and `sync.ts` remains the manual sync
entrypoint.

### Modules

| Module          | Owns                                                                                    |
| --------------- | --------------------------------------------------------------------------------------- |
| `auth`          | Supabase session and API-token verification, sign-in flows, `requireAuth`               |
| `users`         | Application user profiles and account details                                           |
| `health`        | Runtime health check (`/health`) probing engine and database status                     |
| `catalog`       | Models, capabilities, `active` enable/disable, Runware mappings and synced costs, Redis |
| `pricing`       | Selling prices (`model_prices`), markups, discounts, public rates and stateless quotes  |
| `offerings`     | Models a customer can use now, with their options and selling price                     |
| `billing`       | Balances, top-ups (Paddle), reserve/capture/release, refunds; no pricing deps           |
| `generations`   | Validate via `catalog`, quote via `pricing`, snapshot price, reserve via `billing`, run |
| `media`         | Uploaded assets, signed or public Storage URLs, registered generation outputs           |
| `site`          | Seeded static site config (nav, sidebar, footer, media blocks) with hydrated asset URLs |
| `notifications` | Terminal job updates, unread list and read state                                        |
| `fake`          | Temporary, dev only: placeholder provider and unpaid top-ups for local testing          |

### Module files

Each file has one job, and the table below says which.

| File            | Owns                                                            |
| --------------- | --------------------------------------------------------------- |
| `index.ts`      | Public interface: a module-named object of services, plus types |
| `router.ts`     | The module's URLs and the controller for each                   |
| `controller.ts` | Network only: read the request, call one service, write reply   |
| `service.ts`    | Business logic only: the module's rules and decisions           |
| `repository.ts` | Database only: read and write the module's own tables           |
| `types.ts`      | The shapes that cross a boundary                                |
| `constants.ts`  | Fixed values: names, mappings and limits the module shares      |
| `utils.ts`      | Pure helpers only: shape, format or check, no state, no I/O     |
| `middleware.ts` | Module-level request middleware, where the module has it        |
| `worker.ts`     | Background jobs, where the module has them                      |
| `providers/`    | Adapters for external services, where needed                    |

`utils.ts` holds the module's pure helpers: small functions that shape, format
or check values, with no state and no I/O. They keep that work in one place for
the controller, service and repository.

Global middleware — security headers, CORS, compression, body parsing and
logging — lives in `src/middleware`. Middleware that belongs
to one module lives in that module's `middleware.ts`. When another module needs
it, expose it on the module's public object, as `auth.requireAuth` is.

### Module rules

- **Single responsibility.** One file, one job. A helper goes in `utils.ts`,
  SQL in `repository.ts`, a rule in `service.ts`, request and reply in
  `controller.ts` — never in each other's files.
- **Modules talk only through `index.ts`.** Import a module as
  `@/modules/<module>` and use the object it exports, named after the module:
  `import { users } from "@/modules/users"` gives `users`. Everything else —
  controller, service, repository, worker, providers, tables — is private.
  When a need does not fit, extend the object; never reach around it.
- **Mount at the module's name.** `app.ts` mounts each module's router at
  `/api/v1/<module>`, so a URL always names the module that answers it;
  only `/health` sits outside the API prefix.
- **One import path, one exception.** Never import a file inside a module, only
  `@/modules/<module>`. `app.ts` is the only exception: it imports each
  module's `router.ts` to mount it, and nothing else imports a router.
- **Build the public interface, never re-export.** The public interface is one
  object named after the module, such as `export const users = { … }`, built
  from its services; controllers and routers never enter it, and the types
  others use are exported beside it. No `export … from "./file"` barrel, and
  never a generic object name like `contract` — every module would collide on
  import.
- **Own your data.** A module reads and writes its own tables. Cross-module
  joins, direct reads and shared tables are out; the owning module answers.
- **Ask for data, publish facts.** A need is a direct call through the public
  interface. A state change others may care about is an event carrying only the
  fields they need, and the publisher does not know its listeners.
- **Share snapshots, not entities.** A cross-module type is a read model with
  the fields the caller uses, never another module's domain object.
- **One transaction, one module.** A module commits its own changes.
  Cross-module consistency comes from compensation or events, never from a
  transaction that spans boundaries.
- **Keep the shared kernel small.** Cross-cutting technical code lives in
  `infra`, `middleware` and `shared`; domain helpers stay inside
  their module. `shared/types.ts` and `shared/utils.ts` hold the types and
  helpers every module uses, such as the HTTP errors; `middleware` holds only
  request middleware and its own helpers.
- Dependencies stay acyclic and point one way.
- **Orchestrators compose, owners decide.** `offerings` (reads) and
  `generations` (writes) combine other modules through their public objects
  and own no business data of theirs; neither depends on the other. Clients
  get composed answers from these modules, never by joining two responses in
  the lab.

### Catalog sync

The catalog fills its models from provider adapters in `catalog/providers/`;
Runware is the only one. A sync writes what the provider knows and keeps what
we decide:

| Source            | Fields                                                                              |
| ----------------- | ----------------------------------------------------------------------------------- |
| Provider (synced) | Availability, capabilities, upstream cost (highest published rate), vendor and logo |
| Catalog (ours)    | Which models exist and their provider key, name, summary, order                     |
| Pricing (ours)    | Selling price and rules; never synced                                               |

- **The worker schedules the sync** when `RUNWARE_API_KEY` is configured: it
  runs on start and then every `CATALOG_SYNC_INTERVAL_MS` (default 6h).
  `sync.ts` / `catalog:sync` remains for manual runs. A new model still stays
  inactive until its first sync.
- **Scheduling is not the availability split.** A sync overwrites `active`
  with upstream availability, so a model we disabled comes back on; the
  catalog needs separate "disabled by us" and "available upstream" flags. A
  synced cost can also rise above the selling price unnoticed, so the job
  must flag it until the price admin guards the margin.

### Media storage

Files live in Cloudflare R2, reached only through `infra/storage`, which
speaks the S3 API and names its operations after it: `putObject`,
`headObject`, `deleteObject`, `presignPutObject` and `presignGetObject`, plus
`publicObjectUrl` for the public static domain. The engine authorises every
request itself and hands out signed URLs for anything private; the lab never
sees a key.

- **Two buckets, chosen by owner.** `static` holds the platform's own
  files (demo media); `media` holds what users upload or
  generate. A `media_assets` row without an owner is shared and lives in
  `static`; every owned row lives in `media`. The media module's `bucketFor`
  is the only place that decides.
- **Upload in two steps.** `POST /api/v1/media/uploads` checks the declared
  type and size, picks the path (`<owner>/<asset id>.<ext>`) and returns a
  15-minute `PUT` URL with a pending asset. The URL signs `content-type` and
  `content-length`, so R2 rejects any other type or size. The client `PUT`s
  the file, then `POST /api/v1/media/{id}/complete` heads the stored object
  and only marks it ready when its real type and size match; otherwise it is
  deleted.
- **Read through a signed URL.** `GET /api/v1/media/{id}` returns the asset
  with a URL that expires in five minutes. Another user's asset is a 404,
  never a 403. Shared assets reach other modules through
  `media.getSharedAssets`; signing is local, so a batch costs no round trips.
- **List the library.** `GET /api/v1/media` returns the owner's ready assets,
  newest first, with optional `kind`, `origin` and `favorite` filters plus
  `limit`/`cursor` paging. The `favorite` boolean on an asset remains for the
  owner's own library, but the app's hearts no longer use it.
- **Favorites are per-user.** `GET /api/v1/favorites` pages the assets a user
  has liked, `GET /api/v1/favorites/ids` returns every liked id for painting
  hearts, and `PUT`/`DELETE /api/v1/favorites/{id}` toggles one. The gate is
  `media.getVisibleAsset`: a like needs a ready asset that is either shared
  (no owner) or owned by the caller, so a user can like system media plus
  their own uploads and generations but never someone else's. Rows live in
  `favorite_assets(user_id, asset_id)`, so two users liking the same system
  asset are independent.
- **Shared files get permanent URLs.** When `R2_STATIC_PUBLIC_URL` is set,
  `publicObjectUrl` gives each `static` object its public URL instead of a
  signature (`urlExpiresAt: null`). A URL that never changes lets the lab's
  image optimiser, the CDN and the browser cache it for good; a rotating
  signature would make every image cold again. User media in `media` is
  always signed.
- **Production needs a custom domain on `static`.** The bucket's `r2.dev`
  URL is for development only: Cloudflare rate-limits it and serves it
  without its cache. Before launch, connect a domain (e.g.
  `static.<product-domain>`) to the `static` bucket in R2 → Settings → Custom
  Domains, set the engine's `R2_STATIC_PUBLIC_URL` to `https://` plus that
  domain, and set the lab's `STATIC_ASSETS_HOST` to the bare hostname so
  `next/image` may load from it. Without `R2_STATIC_PUBLIC_URL`, shared files
  fall back to signed URLs and every image is re-optimised after each
  re-sign.
- **Abandoned uploads are swept.** The worker deletes user uploads still
  pending an hour after their URL expired: the object first, then the row, so
  a failed delete is retried on the next pass.
- **Bucket rules live in Cloudflare.** Each bucket allows `PUT` and `GET`
  from the lab's origins (CORS). Only `static` may be public, for read, and
  `media` never is. R2 has no type or size
  limits of its own; the signed headers and the completion check enforce
  them.

### Site config

The source of truth for public content is `packages/site-content`. The package
contains typed entries, media metadata and storage keys. It has no database
or storage client. The engine seed uploads or verifies the objects and writes
the same entries to `site_entries` for the read-only site API. Never put user
media, signed links, secrets or authoritative billing rules in this package.

Lab resolves keys against the build-time `STATIC_ASSETS_HOST` for prerendering.
When no hostname is set, media reads use the engine at request time. The
following describes that API.

- **One batch per page.** `GET /api/v1/site` returns all entries (or a subset
  via `?keys=nav,sidebar,footer`), and `GET /api/v1/site/{key}` returns one.
- **Automatic asset hydration.** Any `assetId` UUID nested inside `data` is
  collected and resolved in one batch through `media.getSharedAssets`
  (permanent public URLs, or 6-day signatures returned as `urlsExpireAt`), carrying real dimensions and canonical
  `aspectRatio` from `media_assets`.
- **Uniform grids, justified rows, hand-placed mosaics.** Fixed-ratio surfaces
  (video wall, mega-menu previews) use one uniform cell shape. The explore
  gallery uses justified rows: frames keep their own `aspectRatio`, every full
  row is scaled to span the container, and a short trailing row is widened to
  the edge, so the wall reads left to right then top to bottom with no gaps.
  The home mosaics place tiles on an explicit grid canvas. Explore reveals its
  catalogue a whole row at a time as a sentinel enters the viewport: because a
  row's geometry never depends on the rows after it, appending frames can only
  grow the wall downwards. Until the container is measured the gallery shows a
  neutral skeleton, never real frames in a temporary layout.

### Generations, ledger and events

A generation is quoted, paid for, queued, run and announced across four
modules, each committing only its own rows.

- **Create.** `POST /api/v1/generations` needs an `Idempotency-Key` header.
  Generation checks the inputs through `media` and takes a quote from
  `pricing`, then stores it on the job; the job
  is never repriced. It then holds the quoted total through `billing.reserve`
  and only then makes the job due (`run_after`). A refused hold (402) deletes
  the unpaid job. The same key returns the first job at its first price.
- **The table is the queue.** The worker claims the oldest due job with
  `FOR UPDATE SKIP LOCKED` and a five-minute lease. A job whose lease ran out
  is claimed again, so a killed worker loses nothing; each claim counts an
  attempt, and a write from a superseded attempt is ignored. Retryable
  failures wait and run again, up to three attempts.
- **Terminal states settle once.** Success stores the output through
  `media.registerOutput` and captures the hold; failure releases it. Ledger
  rows carry one idempotency key per step (`reserve:<id>`, `settle:<id>`), so
  a repeated settlement writes nothing.
- **The ledger is append-only.** `transactions` stores positive micros by type;
  available is top-ups, refunds and releases minus holds, and reserved is holds
  minus captures and releases. A per-user advisory lock serialises holds.
- **Facts go out as events.** `infra/events` is an in-process bus. Generation
  publishes `generation.finished` and exposes `generations.onFinished`;
  notifications listens and writes one row per job and outcome. Handlers run
  in the worker process, so events stay in-process until there is more than one.
- **Lists page by cursor.** `shared/utils` parses `?limit=` and `?cursor=` and
  builds `{ items, nextCursor }`; repositories fetch one row past the limit,
  newest first by `(created_at, id)`.

### Infrastructure

`src/infra` is the only place a database, cache, queue, event bus or storage
client is created or imported. `src/infra/index.ts` owns startup
connection, shutdown and health probing (`connectInfra`, `disconnectInfra`,
`checkInfraHealth`), so `app.ts` only wires middleware and module routers and
`main.ts` only starts the server. A strict boundary is what makes later
extraction cheap; the monolith stays one deployment either way.

## Lab

`apps/lab` is the Next.js app. Pages stay thin: each renders one feature
component, so markup and chrome live in `components`. Route groups describe
chrome, not URLs.

### Import boundaries

`components/<feature>` owns product behavior and presentation. The app
composes those components. Shared domain types, transformations and data
access live under `lib/<domain>`. Keep browser-safe helpers separate from
server-only modules. The following rules include type imports and re-exports.

- `components` cannot import `app`. Shared authentication helpers live under
  `lib/auth`. Route handlers stay in `app/api`.
- `lib` cannot import `components`, `app` or `ui`.
- `ui`, `motion` and generic `hooks` cannot import `app`, `components` or
  product code in `lib`. For example, the media kind badge belongs to the
  media card feature.
- The root lint script runs `scripts/check-boundaries.mjs` after Oxlint.
  It checks workspace imports and these layers, then detects cycles in
  local runtime imports. Type-only cycles do not initialize modules.

### Data flow

`src/lib/engine` is the only code that talks to the engine. It is server-only
transport and knows no domain: `engineRequest` sends one call;
`engineCached` serves public reads (site fallback, offerings) from the
`"use cache"` store; `engineGet` reads with the session token, deduped per
request. `engineSend` forwards authenticated requests for handlers and actions.
Engine GETs time out after eight seconds. Endpoint paths live in its
`constants.ts`.

- **Pages fetch directly.** A page or layout reads the engine and passes props
  to its feature component. Stream private reads behind Suspense. Studio shares
  the library across modes and loads history per mode. Assets, Favorites and
  Studio use the same media pagination hook. The settings layout owns the
  shared access gate and each page keeps its own loading boundary. Browser code uses the
  same-origin GET handler for pagination and live generation status only.
- **Share the API shape once.** Import shared response fields from
  `@aquile/contracts` subpaths using type imports. Lab maps API data into
  media items and model options in `lib/media` and `lib/catalog`. Keep
  presentation props local to their components.
- **Writes are server actions.** A feature's `actions.ts` (`"use server"`)
  calls `engineSend`; components update optimistically.
- **`proxy.ts` owns the session.** When the access cookie has expired and a
  refresh cookie remains, the proxy refreshes once, before any page or action
  runs, and writes the new cookies to both the request and the response. The
  access cookie expires a margin before its token, so the engine never sees a
  stale one. Nothing else refreshes.
- **`src/app/api` is only what must be a URL:** the auth routes (OAuth
  redirects, OTP, session, sign-out), the live price quote and Studio reads.
  Studio batches up to 20 generation IDs per request and shares concurrent
  identical reads. Responses are private and never stored in HTTP caches.
- The engine composes answers; the lab never joins two responses.

### Component files

Each folder under `src/components` represents a feature. Keep small features
flat. Split complex features by responsibility when the parts can be understood
and tested independently. Studio groups hooks, guides and inputs. The workspace
hook coordinates submission while history and polling have their own hooks.

| File                   | Holds                                                            |
| ---------------------- | ---------------------------------------------------------------- |
| `index.tsx`            | The component and its logic                                      |
| `types.ts`             | Feature prop types and shared local interfaces                   |
| `constants.ts`         | Every named constant, `UPPER_SNAKE_CASE`, including visible copy |
| `utils.ts`             | Every reusable function, as `function` declarations              |
| `hooks.ts`             | Custom hooks, or individual `hooks/use-*.ts` files               |
| `state.ts`             | Jotai atoms for state shared beyond one component                |
| `<feature>-<part>.tsx` | Private subcomponents                                            |
| `*.test.ts(x)`         | Tests, colocated with the file they cover                        |

- Import the defining file directly; folders hold files, not re-exports.
- One type per shape, reused with `Pick`, `Omit`, an intersection or a shared
  prop type. Prop types are named.

### UI

| Folder                     | Belongs here                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `src/ui`                   | Generic, product-agnostic primitives: one file per component, types and class strings inline                                         |
| `src/components/<feature>` | Anything with product copy, domain types, data, composition or feature state. A part reused inside one feature stays in that feature |
| `src/motion`               | Reusable animation primitives and transitions, each in its own folder                                                                |
| `src/hooks`                | Generic, product-agnostic React hooks, one file per hook                                                                             |
| `src/test`                 | Engine-shaped fixtures for unit tests and e2e; product code never imports them                                                       |

- The same UI in two places is one shared component configured by props.
- The primitive owns height, radius and text scale; call sites override layout
  only. A different size is a change to the primitive, not to one page.
- A primitive grows through named props.
- **Type is readable at arm's length.** Body copy stays at 14px and metadata at
  13px on every breakpoint; there is no desktop-only shrink to 11–12px. Page
  titles run 32px → 40px, and hierarchy comes from weight and
  `text-muted-foreground`, not from ever-smaller type.
- **Surfaces come from tokens.** Container fills use `bg-surface`, raised
  cards and tiles use `bg-surface-raised`, and hover states use
  `bg-surface-hover`. Never paint a container with a raw `bg-white/*`; the
  variables in `globals.css` own the surface tint.
- **A model looks the same everywhere.** `ModelPicker` owns the shared model rows, and `ModelLogo` is the bare
  mark for a closed trigger or inline mention. Never hand-roll a logo + text
  pair in a dropdown.
- **Empty surfaces point forward.** A page with no data explains the next
  action and offers example prompts/hooks that open the studio with the prompt
  prefilled. A filter that hides everything offers a one-click reset instead of
  a blank grid.
- **A skeleton is the loaded page with placeholders.** Content MUST land exactly
  where the skeleton drew it, with no shift. Static copy (headers, actions)
  renders through the same component in both states; data-driven boxes copy
  the live container classes and heights at every breakpoint. Media lists load
  through `MediaGridSkeleton` (assets, favorites); explore's board skeleton
  reuses its slot map.
- **Workspace pages fill their column.** A tool surface takes all the width the
  shell gives it; never center the studio body inside a `max-w-*` box. The
  preview stage only caps itself when the viewport is too short to keep the
  info row and takes in view.

### Performance and motion

- **Prefetch on intent.** Shared links warm other routes on hover, touch or keyboard
  focus. Skip slow or metered connections and coalesce repeated intent for ten
  seconds. Gallery tiles share responsive poster sizes and use the underlying
  asset ID for readiness even when placements have different IDs.
- **Navigation stays honest.** Prefetched routes commit instantly; the bar is
  only the fallback for a slow one. It appears after 120ms, holds briefly at
  full width and fades in 150ms, so a route that commits sooner never shows
  it. Links come from `@/components/link`, which starts the bar on valid
  path-changing clicks and reports Next's own `useLinkStatus` pending state
  for settling; `router.push` callers dispatch
  `NAVIGATION_START_EVENT`, and back/forward ends on the pathname commit.
  After window load, the shell prefetches Home, Explore, Pricing and Video
  Studio one at a time during idle periods. Other links warm on intent.
  Home streams its wall independently of the model catalog. The composer
  reads the models already loaded for the shared shell.
  `staleTimes` keeps recent routes in the client cache. Signing out drives the
  same bar, held for 1.5s, instead of blocking the screen with a modal.
- **Public content is prerendered.** Home, Explore, navigation, footer and
  pricing copy come from the shared package. Explore streams private favorite
  IDs separately. The engine supplies models, live prices and balances.
  Offerings and signed media fallback responses revalidate hourly. Successful
  fallback site reads with permanent URLs revalidate daily.
- **Media paints posters first.** No placeholder colour: `MediaStill` paints
  the server image, or a video's own first frame when it has no poster, and
  `VideoPlayer` sits on top, hidden until it has a frame and then shown at once
  with no fade. Players default to `preload="none"`, and playback starts only
  when the observer reports the clip on screen. Off-screen, hidden-tab, reduced-motion and
  route-commit states pause every player; `MediaResync` re-checks them after
  a commit.
- **The wall waits for idle.** Clips mount after `requestIdleCallback` (or a
  short fallback) so posters own the first frame. Only the leading video
  preloads. Preload the first poster in each of the two always-visible
  columns. Other first-pass posters stay lazy with high fetch priority.
  Home mosaics paint lazy images without waiting for hydration and mount
  players within 240px of the viewport. Reuse poster sizes across the wall
  and galleries to avoid downloading the same image at multiple widths.
- **Motion has a budget.** Hover and focus settle in 120–200ms, menus in
  200–300ms, and panels grow in from their trigger. Animate transform and
  opacity, never layout. A route change is an instant cut: loading states own
  the wait through skeletons, so content never fades in after it lands.
  Reduced motion stops decorative loops and the typing hint.
- **High-frequency state stays local.** The composer's typing cycle lives in
  `ComposerTypingHint`, so a tick re-renders the hint rather than the form,
  and it freezes while the hint is off screen or the tab is hidden.
- **Haptics follow touch.** `useHaptics` wraps the Vibration API and is a
  silent no-op on desktop. A tab switch and a top-up pack tap pulse once; the
  top-up slider ticks as its value changes, rate-limited so a fast drag never
  turns into a buzz.
- **The session is one shared store.** `useSessionUser` reads a module store;
  a check from the last minute is reused by later mounts (the mobile drawer
  remounts on every open). Stale checks, a returning tab and auth events
  revalidate; failed checks are never cached.
- **Fonts preload only when most pages need them.** The serif accent is used
  on login alone, so it loads on demand.
- **Small tiles share the wall encode.** The home pricing mosaic streams
  `preview-wall.mp4`, which the hero has already cached.
- **Video quality is not a budget line.** Generated media is the product, so
  every surface streams the full-resolution preview; never downsample it to
  win a transfer number. Weight is cut by re-encoding at the same resolution,
  and by the poster/`preload`/in-view rules above.
- **Small tiles get a lighter cut of the same resolution.** The wall shows
  three clips across thirty small tiles, so it streams `preview-wall.mp4`
  (native resolution, CRF 30, about half the bytes) while cards, the studio
  and the login hero keep `preview.mp4`. Players never seek: the wall repeats
  a clip across many tiles, and a seek makes each element fetch its own byte
  ranges instead of sharing one download.

### Tests

`vitest.setup.ts` installs a strict fetch mock. Browser suites also load the
framework mocks, jsdom shims and cleanup from `src/test`. A request with no
handler fails its test even if the caller catches the rejection.

- Use `// @vitest-environment node` for pure tests without browser APIs.
- Import session and notification mocks explicitly when needed. Suites that
  mutate shared media state import `@/test/setup/media` to reset it.
- Import test data by domain from `@/test/fixtures` subpaths. Use
  `@/test/render` when components need Jotai and tooltip providers.

- Colocate `<file>.test.ts(x)` next to the file it covers.
- Cover behaviour and rules: components, `utils.ts` and `hooks.ts`.
- Playwright specs live in `src/e2e`, end in `.e2e.ts`, and wait for
  `data-hydrated="true"`.
- Query by role, accessible name, label or visible copy.

## Changing the system

- A product, data or API change starts on the design board, becomes a roadmap
  ticket, and only then becomes code.
- A change to the repository shape or to a convention above updates this file
  in the same change.
- Scripts live in `package.json`; commands are not copied into documentation.
