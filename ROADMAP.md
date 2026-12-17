# Wildscape.ai roadmap

The product design is in [`architecture.excalidraw`](./architecture.excalidraw);
the system and rules are in [`ARCHITECTURE.md`](./ARCHITECTURE.md).

Done already lives there: auth, catalog, pricing, offerings, media, site,
billing ledger, generations API, worker queue, notifications, and the
full lab shell. This file is the remaining work, ordered so each ticket moves a
user closer to one complete workflow — **sign in → fund → configure → generate →
watch → keep** — before quality, hardening and polish.

One ticket at a time, top to bottom. Each says which app owns it, why it is next,
what "done" means, and what it waits on.

## Done

- **P1 — Generate from the studio (lab).** The Generate button now submits
  `POST /api/v1/generations` through `components/studio/actions.ts` with a
  stable `Idempotency-Key`, and the dialog shows the real accepted, funds,
  sign-in and error states. Text-to-media only; references are P5.
- **P4 — Top-ups (engine, lab).** `POST /api/v1/billing/top-ups` creates a
  Paddle checkout with the user and amount in its custom data, and a verified
  `transaction.completed` webhook credits the ledger once. The pricing top-up
  buttons open the checkout; the billing page reflects the real balance.

## P2 — Runware generation provider (engine)

The worker hard-wires the fake provider, so every job renders a placeholder.
The job is already provider-ready (`ProviderJob` carries the model key and
signed input URLs), so this is a drop-in adapter.

- **Scope.** `generations/providers/runware/` implementing `GenerationProvider`:
  map settings to `imageInference`/`videoInference`, submit to Runware, poll the
  `taskUUID` for video, download the result and return `OutputFile`; map errors
  and timeouts to retryable vs terminal. Map `ProviderJob.inputs` by role to
  Runware's `frameImages`, `referenceImages`, `referenceVideos` and
  `referenceAudios`, and strip UI-only `@Image 1` / `@Video 1` / `@Audio 1`
  handles from the prompt before submission. Select the provider at the
  composition root (`worker.ts`) by env, keeping fake for dev.
- **Done when.** A queued job for a catalog model renders real media that lands
  in `/assets`; a provider failure refunds and notifies.
- **Depends on.** P1 to trigger jobs from the UI (testable via the API before).

## P3 — Generation status and output (lab, engine)

A user who generates cannot see that a job is queued, running or done, or open
its result. The API already returns status and signed output/input URLs.

- **Scope.** A "Recent generations" surface (nav + library section) that reads
  `GET /api/v1/generations`, polls while any is non-terminal, and opens the
  signed output inline. Surface failures with their code and refund state.
- **Done when.** Queued → running → succeeded/failed is visible without a
  reload, and the output plays from the generation itself.
- **Depends on.** P1 (jobs), P2 (real output).

## P5 — Reference uploads (lab, engine)

Attaching a reference only stores the filename; no asset is uploaded, so
image-to-video and edit jobs cannot exist.

- **Scope.** Upload via the existing two-step media flow
  (`POST /media/uploads` → `PUT` → `/complete`), keep the returned `assetId`,
  and send it as generation `inputs` with a role. Pick from `/assets` too.
- **Done when.** A reference attaches, uploads, and the generation carries it as
  an input with a signed URL to the provider.
- **Depends on.** P1.

## P6 — Settlement recovery (engine)

A crash between a terminal write and its capture/release, or between insert and
hold, leaves a hold stuck forever.

- **Scope.** A worker sweep that settles terminal jobs whose `settle:<id>` did
  not land, and removes jobs left unpaid between insert and hold.
- **Done when.** Re-running the sweep never double-charges, and a simulated
  crash self-heals.
- **Depends on.** Nothing.

## P7 — Draft resume (lab)

A signed-out visitor who fills the studio loses the draft at sign-in.

- **Scope.** Persist the draft client-side, resume it after auth, and continue to
  P1's submit.
- **Done when.** Fill → sign in → generate continues with the same prompt and
  settings.
- **Depends on.** P1.

## P8 — Price admin and margin guard (engine)

Prices can only be set by SQL; a synced cost can rise above the selling price
unnoticed.

- **Scope.** Admin routes to set a model's price and rules, refusing a price
  below the synced upstream cost (or requiring an explicit override).
- **Done when.** An operator can price a model from the API and a below-cost
  price is rejected.
- **Depends on.** P9's availability split to be safe with sync.

## P9 — Scheduled catalog sync and availability split (engine)

The sync is manual and overwrites `active`, so a model we disabled comes back
on, and a cost spike is silent.

- **Scope.** Run the sync as a scheduled worker job; split "disabled by us" from
  "available upstream"; flag a cost above the selling price.
- **Done when.** A scheduled sync keeps a manual disable in place and reports
  margin breaks.
- **Depends on.** P8 (margin guard).

## P10 — Notifications unread and mark-all (engine, lab)

Only list and single-mark-read exist; the nav cannot show a count.

- **Scope.** An unread count on the list (or a small endpoint) and mark-all-read
  in one call; wire the nav badge.
- **Done when.** The badge reflects unread items and clears in one action.
- **Depends on.** P2 (terminal events).

## P11 — Programmatic API: tokens and OpenAPI (engine)

Server-to-server use needs hashed, user-owned keys, and the API needs a contract.

- **Scope.** Hashed API keys owned by a user row; a key can create and read a
  generation; a revoked key gets 401. Add the OpenAPI file and a runnable
  example covering every route.
- **Done when.** A token generates a job end to end and revoking it fails closed.
- **Depends on.** P2.

## P12 — Hardening (engine)

Correctness and operations before load.

- **Scope.** Authorization tests on every route (owner / other user / anonymous,
  foreign ids 404); request ids, queue depth, ack and completion latency,
  settlement failures and webhook replays; Redis cache-aside in `infra/cache`
  with invalidation; p95 under 1s at target load measured in CI.
- **Done when.** The suite and dashboards cover the invariants above.
- **Depends on.** P4 (webhooks), P6 (settlements).

## P13 — UI refinement and end-to-end (lab)

Polish and prove the whole thing.

- **Scope.** Empty states that point forward, skeleton parity, motion and
  reduced-motion passes, media quality rules; seeded-engine Playwright for
  sign-in, upload, quote, generate, notify, history, top-up, the failure path
  and a worker restart.
- **Edge-case and production-readiness checklist.** One point at a time, top
  to bottom:
  1. **Crash containment** — route `error.tsx`, `global-error.tsx`,
     `not-found.tsx`, and component boundaries around Studio, nav menus, media
     viewer and billing, with retry and recovery.
  2. **Network and request failures** — timeouts, offline and server errors,
     with failed actions surfaced and clear retry paths instead of dead ends.
  3. **Auth and session edge cases** — expired sessions, signed-out actions,
     login `next` redirects, and preserving intent or draft through sign-in.
  4. **Media failure and loading states** — broken image, video and audio
     fallbacks, slow loading, and no stuck skeletons or layout shift.
  5. **Empty states and filters** — Explore, assets, favorites, notifications,
     billing, and invalid or empty filter results, each with a next action.
  6. **Loading and skeleton parity** — route-specific skeletons matching final
     layout; no generic centered loader or content jump.
  7. **Accessibility, motion and responsive edges** — keyboard and focus
     behavior, labels, touch targets, overflow, and reduced-motion handling.
  8. **Rate limiting** — bound abuse on auth, uploads, generations, top-ups and
     webhooks; return `429` with retry guidance and safe client messaging.
  9. **Caching** — cache public/static reads, media and repeated catalog/site
     queries with explicit headers and invalidation; never cache private or
     session data incorrectly.
  10. **Analytics** — privacy-safe event taxonomy with consent/opt-out and no
      PII; track the sign-in → fund → configure → generate → watch → keep
      funnel plus key failure and performance signals.
- **Done when.** The checklist is complete, the e2e suite
  passes against a seeded engine, and loaded states never shift.
- **Depends on.** P1–P11.

## Launch blockers to remember

- Custom domain on the `static` R2 bucket, `R2_STATIC_PUBLIC_URL` (engine) and
  `STATIC_ASSETS_HOST` (lab).
- Supabase email limits: raise the send rate and lower the per-address interval
  (or custom SMTP) so the login burst works.
- Paddle live account: set `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET`,
  `PADDLE_PRODUCT_ID`, `PADDLE_ENVIRONMENT=production`, and the lab's
  `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` + `NEXT_PUBLIC_PADDLE_ENV=production`, point the webhook at
  `/api/billing/webhooks/paddle` (the lab forwards it to the engine), and set
  the product's default payment link to return to `/settings/billing`.
