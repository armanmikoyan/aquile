# Aquile roadmap

Work through stages 1–11 before launch. Check off each item after verifying
it in development. Stage 12 is follow-up work.

## 1. Isolate development and production

Use two environments only. Share one R2 bucket across both for now.

- [ ] Move development off the temporarily shared Supabase project before launch
      for authentication, data, balances and queues.
- [x] Reject mismatched Auth and database project references before startup.
      Allow matching hosted endpoints in development without an extra setting.
- [x] Prefix new private media by deployment and scope background deletions.
- [ ] Map static and private media storage to the shared bucket. Scope new
      object keys by environment and purpose. Inventory existing keys before
      changing paths so existing URLs and references keep working.
- [ ] Keep the bucket private. Serve only public static paths through a
      filtered CDN route. Verify private media requires authorized access
      and development cleanup cannot delete production objects.
- [x] Select generation through one shared provider interface at worker startup.
      Use the fake in development and Runware in production. Remove the local
      paid override and reject conflicting configuration before claiming jobs.
- [ ] Use Paddle sandbox in development and live Paddle in production. Verify
      that Lab and Engine agree on the environment, client token, API key,
      product IDs and webhook destination. Keep webhook secrets separate.

### Match the Runware API in development

- [x] Extend the existing fake at the network boundary. Use the production
      request builder, response parser, polling, retries and download code.
      Reject unexpected requests locally. Prove fake mode works without a
      provider key and cannot send generation requests to Runware.
- [x] Check local authorization, JSON content type, task type and request
      shape. Reproduce image bytes for the same generation and report the
      actual local output dimensions and duration.
- [ ] Build versioned fixtures from documented examples and sanitized Runware
      exchanges for each supported task. Validate HTTP methods, paths, headers,
      task IDs, inputs and settings. Reject invalid requests as Runware does.
- [ ] Match success and error responses, including HTTP status, headers,
      JSON structure, field types, omitted fields, error codes, messages and
      retry hints. Record gaps where real behavior is still unverified.
- [ ] Track each task across polls and worker restarts. Match duplicate
      submissions and unknown task IDs. Default to a five-second render and
      return stable placeholder files with matching format and media metadata.
- [ ] Provide repeatable scenarios for validation and authentication errors,
      rate limits, outages, timeouts, lost responses after acceptance, slow
      jobs, permanent failures, expired output links and corrupt downloads.
- [ ] Run contract checks in CI against the fixtures and flag differences
      when updating Runware integrations. Never call paid inference in CI.

## 2. Clarify module ownership and contracts

- [x] Enforce public module imports for worker entry points and prevent
      queue infrastructure from importing business modules.
- [x] Validate database targets through shared startup for API, workers,
      catalog sync and seeding. Validate concurrency before starting jobs.
- [x] Share the HTTP error response type and test Lab handling of Engine errors.
- [ ] Keep authorization, validation, pricing and financial writes in Engine.
      Route all balance changes through Billing. Keep Lab focused on rendering,
      cookies, user interactions and forwarding requests.
- [ ] Centralize remaining configuration and shared request and response
      contracts. Test compatibility between Lab and Engine.

## 3. Make sessions reliable

- [x] Treat malformed access-token JSON as rejected credentials before
      calling Supabase. Cover invalid cookies without network access.
- [x] Share overlapping refreshes for the same token within one Engine
      process. Keep different accounts isolated and discard settled requests.
- [x] Bound Lab requests to Engine and Supabase refresh requests. Keep
      automatic session retries bounded across component remounts.
- [x] Propagate confirmed sign-out across tabs and clear stored submission
      keys on explicit sign-out or switching accounts.
- [ ] Verify rotation across multiple Engine instances, late cookie writes
      and redirect recovery for missing, expired and rejected access tokens.
- [ ] Preserve drafts, pending jobs and retry keys during same-account recovery.
      Exercise account changes and draft recovery in two browser tabs.

## 4. Protect payments and balances

- [x] Resolve the checkout token at submission. Verify direct visits and Help →
      Pricing reach a local Engine stub in a production build.
- [ ] Persist checkout terms and versioned fees. Prevent duplicate checkouts
      and handle cancellation, expiration and abandoned payments.
- [x] Verify locally signed Paddle webhook replay, refund before completion,
      partial refunds and chargeback reversals against disposable PostgreSQL.
- [x] Test simultaneous holds, duplicate credits and competing capture and
      release operations against the ledger in disposable PostgreSQL.
- [x] Lease and reconcile recorded pending checkouts after browser closure.
- [ ] Validate the full delivery path in Paddle Sandbox.
- [ ] Enforce immutable ledger history and verify balances against it.
- [x] Stop repeated settlement and verify deletion in disposable PostgreSQL.
- [ ] Verify existing stuck records against the ledger during deployment.

## 5. Move queue execution to pg-boss

- [ ] Verify Supabase pooler compatibility, schema permissions and transaction
      integration on hosted infrastructure.
- [x] Prove a rollback removes the job, generation and hold together locally.
- [x] Keep generation IDs public and queue IDs internal. Enqueue work in the
      same transaction that creates the generation and reserves funds.
- [x] Add opt-in pg-boss audio, image and video queues with dead-letter handling.
- [ ] Migrate the remaining scheduled tasks for recovery, settlement,
      payment reconciliation, cleanup and catalog sync jobs.
- [ ] Set concurrency, retry backoff, expiry, retention and dead-letter handling
      per queue. Test graceful shutdown, restarts and multiple workers.
- [ ] Plan a reversible cutover for queued and running jobs. Verify no job is
      lost or submitted twice before retiring the custom dispatcher.

## 6. Make generation provider-independent

- [ ] Define provider operations for submission, status, results, recovery,
      validation, normalized errors and cancellation where supported.
- [x] Record attempt times, retries, lease expiry and outcomes against the
      generation ID used as the provider task ID. Resume the fake render clock.
- [ ] Collect actual provider costs and compare attempts with provider records.
- [x] Retain unresolved keys per account, tab, mode and payload. Restore
      older single-key records and handle out-of-order responses.
- [ ] Verify double-clicks and lost responses end to end across login.
- [x] Accept 30 references at the API parsing layer while retaining per-model limits.
- [ ] Verify provider limits and validate prompts, inputs, duration, aspect ratio,
      resolution and price before placing a hold.
- [ ] Distinguish confirmed rejection from uncertain acceptance. Resume existing
      tasks safely after timeouts or crashes and refresh expired output URLs.
- [x] Bound provider downloads using both declared and streamed size.
- [x] Decode a sample before publication and release holds on corrupt output.
- [ ] Verify storage outage recovery and refunds end to end.
- [x] Include failed jobs in initial Studio history and subsequent pages.
- [ ] Verify Recreate preserves
      compatible prompts, references, mentions and settings.

## 7. Harden assets and storage

- [ ] Validate actual uploaded formats, sizes, dimensions and durations.
      Keep incomplete uploads private and support interrupted upload recovery.
- [ ] Renew expired signed URLs and enforce ownership on each operation.
      Test deleted references across Assets, Favorites, Explore and Studio.
- [ ] Test existing deletion retries and abandoned upload cleanup with mixed
      environment fixtures. Verify orphaned outputs are reclaimed safely.

## 8. Simplify frontend data handling

- [ ] Evaluate TanStack Query for authenticated server data, starting with
      generation polling. Keep drafts and local controls in Jotai.
- [ ] Consolidate request deduplication, retries and cache invalidation for
      balances, jobs, assets, favorites, billing history and model availability.
- [x] Pause generation polling on 401 and retry after same-owner verification.
- [ ] Verify recovery through prolonged outages and real token rotation.

## 9. Protect catalog and pricing ownership

- [ ] Verify catalog sync updates availability without overriding curated
      settings or customer prices. Route existing rate and capability warnings
      to the review process in stage 10.
- [ ] Track actual generation costs and report margins by model and price version.

## 10. Monitor operations and automate recovery

- [ ] Connect Sentry and structured logs. Correlate requests, generations,
      queue jobs, provider attempts, settlements and assets. Redact secrets.
- [x] Expose API readiness and worker heartbeat checks. Test incident deduplication.
- [ ] Add a dashboard
      for queue age, failures, latency, connection pools and unpaid credits.
- [ ] Start with 15-second heartbeats, 30-second job recovery, one-minute
      settlement checks and five-minute payment reconciliation. Tune using
      observed workload and provider limits.
- [ ] Check availability every 15 minutes, sweep storage hourly, sync the
      catalog every six hours and audit ledger consistency and retention daily.
- [ ] Send operational alerts to a private Telegram chat through an Aquile bot.
  - [ ] Monitor worker heartbeats and database availability independently so
        outages can still trigger alerts.
  - [ ] Flag paid top-ups missing credits, failed settlements, stuck generations
        and spikes in generation failures.
  - [ ] Report model availability changes, capability changes and provider price
        increases. Include old and new rates for manual pricing review.
  - [ ] Send one alert per incident and one recovery message when it clears.
        Label the environment and exclude customer data and secrets.
  - [ ] Test delivery, duplicate suppression and recovery in development by stopping
        and restarting a worker.

## 11. Verify deployments and release readiness

### Automate critical end-to-end journeys

- [x] Run duplicate submission through pg-boss, fake inference, decoding,
      publication and settlement on disposable PostgreSQL with a storage stub.
- [ ] Run Playwright against a production build of Lab connected to Engine,
      PostgreSQL and the worker. Use isolated development accounts, Paddle
      sandbox, fake generation and a per-run storage prefix. Clean up test data.
- [ ] **Login** — cover email and Google sign-in, invalid and expired codes,
      session refresh, sign-out across tabs and account switching. Verify
      redirect loops never occur and private data stays with its owner.
- [ ] **Paddle sandbox checkout** — open Pricing directly and through Help.
      Use the real Paddle sandbox checkout and test payment methods. Confirm
      a successful top-up credits the ledger and UI exactly once. Verify
      declined and cancelled payments leave the balance unchanged.
- [ ] **Paddle sandbox webhooks** — route signed events to development.
      Close the browser before confirmation, replay a delivery and verify
      one credit. Test delayed delivery, reconciliation and partial and full
      refunds against the sandbox transaction, ledger and displayed balance.
- [ ] **Generation** — submit image, video and audio jobs. Verify the quoted
      hold, job ID, status transitions, playable or viewable output, history
      after reload and exactly one capture. Reject insufficient funds.
- [ ] **Provider errors** — run the Stage 1 scenarios through Studio, Engine,
      the worker, storage and ledger. Assert the public API response, visible
      error, retry count and final balance, including release on `[fail]`.
- [ ] **Recovery** — double-click Generate, lose a submission response, restart
      the worker and reconnect after session expiry. Verify one job per intent,
      no duplicate charges and full release of holds on terminal failure.
- [ ] **Assets and Explore** — upload a reference, favorite it, recreate a scene
      and verify the prompt, attachments and settings. Test expired links,
      deletion and denied access from a second account.
- [ ] Gate pull requests on repeatable critical journeys using controlled
      external responses. Require the real Paddle sandbox suite before release.
      Reject live payment credentials and endpoints in the test runner.
      Save redacted failure traces and screenshots for diagnosis.

### Deployment and release checks

- [x] Replace obsolete event assertions with settlement and deletion tests.
      Gate image publication on Engine, PostgreSQL and Lab tests.
- [ ] Add queue and migration tests to the release gate.
- [ ] Exercise concurrent submissions, browser closure, outages, worker crashes
      and deployments during generation. Verify job outcomes and ledger balances.
- [ ] Validate configuration, HTTPS, secure cookies and migrations. Wait for
      API and worker readiness, then smoke-test each deployment.
- [ ] Document rollback and rehearse database backup restoration in isolation.
- [ ] Deploy Engine and its worker in the database region. Keep the Lab server
      nearby. Before opening traffic, measure warm database round trips, connection
      setup, pool waits and p95 navigation time under concurrent load.
- [ ] Run `npm run catalog:sync` against the public index. Before enabling live
      generation, configure the worker’s Runware key and verify account access to
      the models offered for sale.
- [ ] Verify the favorites backfill and confirm no deployed Engine still reads
      `media_assets.favorite` before dropping the legacy column and index.
- [ ] Load-test generation throughput, queue wait, memory and provider limits.
      Tune concurrency by workload and compare database plans on realistic data.
- [ ] Verify storage retries, slow networks, empty results, accessibility
      and reduced motion in a seeded browser session.
- [ ] Repeat the full visual UI audit on the release candidate.
  - [ ] Confirm every screen and component consistently follows the shared
        design system in `apps/lab/src/app/globals.css`. Resolve all remaining
        inconsistencies and one-off style overrides before launch.
  - [ ] Review every public and signed-in screen on phones (including 320px),
        tablets and desktop. Check loading, empty, populated and error states
        with a seeded account, including Assets, history, settings and billing.
  - [ ] Compare typography, colors, contrast, spacing, alignment, icons,
        badges, media overlays and control sizes against the design system.
        Check touch targets, clipped text, wrapping and layout shifts.
  - [ ] Verify the Studio switcher stays full width on phones and tablets
        and keeps its height when changing tabs.
  - [ ] Fix issues in priority order, then recheck each affected viewport.
        Capture matched before-and-after screenshots with an independent
        comparison toggle for each changed component.
- [ ] Verify owner isolation and rate limits.

## 12. After launch

- [ ] Separate development and production R2 buckets and credentials. Copy
      and verify objects, switch reads and writes, test rollback and retire
      old keys only after confirming references and access controls.
- [ ] Measure polling load and evaluate server-sent events for job and balance
      updates. Retain polling fallback and catch up after reconnecting.
- [ ] Scale workers independently and add dedicated instances or load balancing
      when queue latency and resource usage justify it.

## Product work

- [ ] Add price administration and schedule the margin reports from stage 9.
- [ ] Design programmatic access, revocation and OpenAPI documentation.
- [ ] Define consent-aware analytics for the creation flow.

## Launch blockers to remember

- Public access restricted to static assets through a filtered CDN route, `R2_STATIC_PUBLIC_URL` (engine) and
  `STATIC_ASSETS_HOST` (lab).
- Supabase email limits: raise the send rate and lower the per-address interval
  (or custom SMTP) so the login burst works.
- Paddle live account: set `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET`,
  `PADDLE_PRODUCT_ID`, `PADDLE_ENVIRONMENT=production`, and the lab's
  `PADDLE_CLIENT_TOKEN` + `PADDLE_ENVIRONMENT=production`, point the webhook at
  `/api/billing/webhooks/paddle` (the lab forwards it to the engine), and set
  the product's default payment link to return to `/settings/billing`.
