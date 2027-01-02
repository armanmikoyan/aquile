# Aquile roadmap

Finish and verify stages 1–11 before starting cleanup. Stage 12 is the final
pre-launch stage. Stage 13 covers follow-up work after launch.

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
- [x] Start the local five-second render on acceptance, preserve the clock on
      duplicate requests, reject premature downloads and resume from the saved
      submission time. Verify JPEG, WebP, MP3, OGG, FLAC and M4A with ffprobe.
- [ ] Compare duplicate submissions and unknown IDs against recorded Runware
      responses. Verify media dimensions and duration against real results.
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
- [x] Verify bounded retries, manual recovery and cross-tab sign-out with
      simulated session responses in Chromium.
- [ ] Verify rotation across multiple Engine instances, late cookie writes
      and redirect recovery for missing, expired and rejected access tokens.
- [ ] Preserve drafts, pending jobs and retry keys during same-account recovery.
      Exercise account changes and draft recovery in two browser tabs.

## 4. Protect payments and balances

- [x] Resolve the checkout token at submission. Verify direct visits and Help →
      Pricing reach a local Engine stub in a production build.
- [x] Store versioned checkout fees, share simultaneous clicks within one
      Engine process and verify a synthetic Paddle draft by reading it back.
- [ ] Prevent duplicate checkout creation across instances and handle
      cancellation, expiration and abandoned payments.
- [x] Verify locally signed Paddle webhook replay, refund before completion,
      partial refunds and chargeback reversals against disposable PostgreSQL.
- [x] Test simultaneous holds, duplicate credits and competing capture and
      release operations against the ledger in disposable PostgreSQL.
- [x] Lease and reconcile recorded pending checkouts after browser closure.
- [ ] Validate the full delivery path in Paddle Sandbox.
- [x] Test ledger mutation guards and daily hold and settlement audits in
      isolated PostgreSQL. Preserve account erasure and generation deletion.
- [ ] Review and deploy the ledger migration and reconcile account balances.
- [x] Stop repeated settlement and verify deletion in disposable PostgreSQL.
- [ ] Verify existing stuck records against the ledger during deployment.

## 5. Move queue execution to pg-boss

- [ ] Prevent Supabase session exhaustion (`EMAXCONNSESSION`). Measure usage
      across shared environments, replicas and overlapping deployments. Test
      caps of 5 database and 1 pg-boss connections for the API, and 3 database
      and 2 pg-boss connections for the worker. One pair would use at most 11
      of 15 sessions. Verify under concurrent load and during rollout that
      `/health` stays healthy and jobs complete without connection errors.
- [ ] Verify Supabase pooler compatibility, schema permissions and transaction
      integration on hosted infrastructure.
- [x] Prove a rollback removes the job, generation and hold together locally.
- [x] Keep generation IDs public and queue IDs internal. Enqueue work in the
      same transaction that creates the generation and reserves funds.
- [x] Use pg-boss exclusively for audio, image and video queues with dead-letter handling.
- [x] Use pg-boss schedules for generation and payment recovery, storage
      cleanup, receipt expiry, catalog sync and ledger audits.
- [ ] Verify recurring jobs under overlapping workers and clock changes.
- [ ] Set concurrency, retry backoff, expiry, retention and dead-letter handling
      per queue. Test graceful shutdown, restarts and multiple workers.
- [x] Remove the custom generation dispatcher and queue driver switch.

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

## 8. Frontend data handling and server caching

- [ ] Evaluate TanStack Query for authenticated server data, starting with
      generation polling. Keep drafts and local controls in Jotai.
- [ ] Consolidate request deduplication, retries and cache invalidation for
      balances, jobs, assets, favorites, billing history and model availability.
- [x] Pause generation polling on 401 and retry after same-owner verification.
- [ ] Verify recovery through prolonged outages and real token rotation.

### Redis caching in Engine

- [ ] Measure repeated database reads and add Redis for frequently requested
      public catalog and model availability data. Keep static homepage URLs
      in code. Keep pg-boss responsible for durable job delivery.
- [ ] Separate development and production keys and credentials. Restrict network
      access, encrypt connections and set memory and eviction limits.
- [ ] Define expiry and invalidation rules per key. Invalidate after committed
      catalog changes, stagger expiry and combine concurrent requests for the
      same missing key. Verify updates propagate across Engine instances.
- [ ] Keep private data, tokens and signed URLs out of shared caches. Recheck
      model availability, prices, permissions and balances against authoritative
      records before accepting a job. Never rely on Redis for settlement,
      idempotency or payment confirmation.
- [ ] Bound Redis waits and database fallback concurrency. Test outages,
      reconnects, eviction, stale entries and simultaneous misses. Monitor
      hit rate, latency, errors, memory, evictions and database load.

## 9. Protect catalog and pricing ownership

- [ ] Verify catalog sync updates availability without overriding curated
      settings or customer prices. Route existing rate and capability warnings
      to the review process in stage 10.
- [x] Request provider cost and log reported cost and quoted margin by model
      and price version when present.
- [ ] Persist and reconcile provider costs and aggregate margins across attempts.

## 10. Monitor operations and automate recovery

- [ ] Connect Sentry and structured logs. Correlate requests, generations,
      queue jobs, provider attempts, settlements and assets. Redact secrets.
- [x] Expose API readiness and worker heartbeat checks. Test incident deduplication.
- [ ] Add a dashboard
      for queue age, failures, latency, connection pools and unpaid credits.
- [ ] Measure recovery delays, heartbeat gaps and cleanup throughput against
      the schedule documented in README. Tune with observed production load.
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

### Non-negotiable production guarantees

Each guarantee blocks release until a repeatable test demonstrates it.
Link the test and its final result to each item.

- [ ] Concurrent requests cannot spend the same available balance twice.
- [ ] One generation intent cannot create two paid provider jobs, even after
      a double-click, timeout or retry.
- [ ] A terminal generation failure releases its hold exactly once. Alert on
      reservations that remain open beyond the recovery deadline.
- [ ] Every successful payment is accounted for and credited exactly once,
      even if the browser closes or a webhook is lost.
- [ ] Users cannot list, preview, download, modify or delete another account's
      private assets.
- [ ] Accepted jobs survive API and worker restarts and reach a recorded outcome.
- [ ] Provider outages cannot cause unbounded retries or spending. Verify both
      retry limits and spending limits during a prolonged outage.
- [ ] Development cannot submit paid generation requests, even if live
      credentials are supplied accidentally.
- [ ] Every critical failure has a detection signal, an alert recipient and
      a recovery procedure demonstrated in an isolated rehearsal.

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
- [ ] **Complete account journey** — sign in with an empty account, try to
      generate without funds, top up through Paddle sandbox, upload and select
      a reference, generate, preview, favorite and download the result. Sign
      out and back in, verify history and balance, then unfavorite and delete.
      Match the visible result to the stored asset, job and ledger entries.
- [ ] **Uploads** — exercise file selection and drag and drop for supported
      images, videos and audio. Cover cancellation, invalid formats, size and
      duration limits, interrupted transfers, retry and expired signed URLs.
      Verify only completed uploads become selectable and no duplicates appear.
- [ ] **Selection and Studio** — cover every mode and feature, model switching,
      dependent options, price updates, asset picker tabs, single and multiple
      selection, limits, deselection, replacement, cancellation and confirmation.
      Verify attachment order, roles and prompt mentions in the submitted job.
- [ ] **Explore and Favorites** — test likes and unlikes from every entry point,
      rapid clicks, failed saves, pagination and empty states. Verify counts,
      membership and persistence after navigation and reload. Exercise Recreate,
      Edit Video and Character Swap with the expected sources and settings.
- [ ] **Preview and deletion** — verify playback, download contents, sharing
      and copy actions where offered. Cancel and confirm deletion of uploads
      and generations. Check active jobs, stale references, failed deletes,
      cleanup retries, history, favorites and access from another account.
- [ ] Gate pull requests on repeatable critical journeys using controlled
      external responses. Require the real Paddle sandbox suite before release.
      Reject live payment credentials and endpoints in the test runner.
      Save redacted failure traces and screenshots for diagnosis.

### Critical edge cases and recovery

For each case, record the starting state, failure point, expected user message,
allowed retry and final stored state. Use isolated fixtures and deterministic
failure injection. Check the outcome again after reload and reconciliation.

- [ ] **Session races** — expire a session during upload, checkout and Generate.
      Sign out or switch accounts in another tab while refresh is in flight.
      A late response must never restore the previous user, expose their draft
      or repeat an action under the new account.
- [ ] **Concurrent spending** — submit two distinct jobs from different tabs
      with funds for only one. Test exact balance, one unit short, a price
      change after quoting and a refund during an active hold. Verify only
      funded jobs reach the provider and every ledger change is explainable.
- [ ] **Payment ordering** — simulate a successful payment with a lost browser
      response, a webhook before checkout persistence, concurrent reconciliation
      and duplicate or out-of-order adjustments. Reject invalid signatures and
      mismatched transaction terms. Verify exactly one net credit or reversal.
- [ ] **Uncertain generation acceptance** — interrupt the worker before send,
      after provider acceptance, after output storage and after settlement but
      before queue acknowledgement. Replay identical requests and reuse the
      key with changed inputs. Never blindly resubmit an uncertain paid task.
      Verify one published result at most, one terminal settlement and a
      visible recovery path for unresolved jobs.
- [ ] **Media races** — delete a selected reference before submission, expire
      a signed URL mid-transfer and interrupt a multipart upload. Simulate
      missing, corrupt and partially written outputs. Verify actionable errors,
      safe retries, cleanup and no charge for unusable results.
- [ ] **Dependency outages** — interrupt the database connection during commit,
      exhaust the connection pool, return provider rate limits and disable a
      model while jobs are queued. Verify bounded retries, failure isolation,
      recovery after restart and alerts for work that cannot recover.
- [ ] **Release and restore** — submit from an old browser tab after deployment.
      Restore an isolated backup taken before recent payments and completed
      jobs. Reconcile against simulated external records before resuming
      dispatch. Verify no repeated charge, credit or provider submission.

### Verify every user interaction

- [ ] Maintain a checklist by route, account state, screen size and control.
      Record the expected outcome, browser test and supporting unit or
      integration tests for each action. Include menus, dialogs, mobile sheets,
      loading, empty and error states, and actions revealed on hover or focus.
- [ ] Cover remaining navigation, links, forms, tabs, filters, settings, billing
      history, help, account actions and recovery buttons. Exercise mouse,
      keyboard and touch, including dismissal, back navigation and reload.
- [ ] Make each browser test assert the intended outcome. A successful click
      alone is insufficient. Verify the destination, visible state, downloaded
      file or saved change as applicable. For blocked actions, verify the
      reason is visible and no unintended request, charge or mutation occurs.
- [ ] Add unit tests for validation, permissions, pricing, selection rules,
      state transitions, duplicate actions, retries and error recovery.
      Use integration tests to verify API, database, queue and storage effects.
- [ ] Require new or changed controls to update the checklist and tests in
      the same pull request. Block release for unverified actions, broken
      links, enabled controls with no effect, unexpected browser errors or
      skipped critical journeys. Record evidence against the tested revision.

### Zero-downtime deployments only

- [ ] Keep the current release serving traffic until replacement Lab, Engine
      and worker instances pass readiness checks. Shift traffic gradually,
      drain in-flight requests and hand off jobs without duplicate submission.
- [ ] Keep database changes compatible with both releases during rollout and
      rollback. Defer destructive cleanup until the previous version is retired.
      Block any release that requires a service interruption.
- [ ] Rehearse rollout, failed readiness and rollback under continuous traffic.
      Monitor public pages and signed-in sessions, including already-open tabs,
      uploads, checkout callbacks and active jobs. Require zero downtime,
      zero deployment-caused request failures and no lost or duplicated work.

### SEO and generative engine optimization (GEO)

- [ ] Crawl public pages and verify status codes, redirects, canonical URLs,
      titles, descriptions, internal links, robots directives and sitemap coverage.
      Keep private pages, signed URLs and test environments out of search results.
- [ ] Check that crawlers can read public product, model, pricing and help
      content in rendered HTML. Compare factual answers and structured data
      with visible content and current catalog and pricing records.

### Accessibility

- [ ] Audit public and signed-in journeys against WCAG 2.2 AA using automated
      checks and manual keyboard, screen reader, zoom and mobile testing.
      Verify focus order and restoration, accessible names, contrast, reflow,
      reduced motion and alternatives to drag-only controls.
- [ ] Verify validation errors, upload progress, balance changes and generation
      outcomes are announced and understandable without relying on color.

### Analytics integration

- [ ] Integrate consent-aware analytics before launch. Define event names,
      triggers and allowed properties for visits, sign-in, checkout, confirmed
      payment, upload, generation submission, completion and failure.
- [ ] Verify consent refusal and withdrawal, account switching and duplicate
      prevention across retries and reloads. Exclude prompts, media, signed
      URLs, credentials and payment details. Keep test traffic separate.
- [ ] Compare conversion counts with confirmed payments and generation records
      for consented test journeys. Verify blocked or unavailable analytics
      never interrupt product flows.

### Deployment and release checks

- [x] Replace obsolete event assertions with settlement and deletion tests.
      Gate image publication on Engine, PostgreSQL and Lab tests.
- [x] Include disposable migration and queue checks and Chromium session
      recovery tests in the release gate.
- [x] Verify a stale worker cannot finalize a reclaimed job. Simulate a failed
      object write and verify recovery with one charge. Verify a terminal fake
      provider failure releases the hold in disposable PostgreSQL.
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
- [ ] Before rollout, reconcile unversioned Paddle orders, unprefixed private
      assets and unmatched favorite flags. Verify migration guards, deployment
      isolation of retry keys and rollback on an isolated database copy.
- [ ] Prepare the Stage 12 load test with realistic data volumes and measured
      request rates. Compare database plans and set worker concurrency against
      memory, connection budgets and provider limits.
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

## 12. Final cleanup and full verification

Start only when stages 1–11 are complete. Run final verification after all
cleanup changes have landed.

- [ ] Remove legacy code paths, compatibility branches, retired feature flags
      and obsolete API aliases after verifying active callers and stored data
      use the current implementation. Update fixtures and documentation.
- [ ] Remove dead code, duplicate logic, unused dependencies, obsolete scripts,
      configuration and infrastructure. Simplify overlapping implementations.
      Profile slow queries and request paths before and after optimization.
- [ ] Cross-check static analysis, imports, dynamic entry points and coverage
      against the interaction checklist. Investigate unreferenced handlers
      and unreachable branches. Fix or remove inert controls and rerun their
      journeys after cleanup. Uncovered code alone does not prove it is unused.
- [ ] Trace asset usage through dynamic paths, manifests, stored references,
      public URLs and generated content. Remove confirmed duplicates and
      unused files without breaking existing links.
- [ ] Inventory tables, columns, indexes, triggers, functions, stale rows and
      orphaned objects. Check all consumers, retention rules and ownership.
      Preview affected counts and verify backup restoration on an isolated
      copy before approved deletions. Preserve ledger and audit history.
- [ ] Identify obsolete migrations and remove superseded files only after
      verifying a replacement baseline, migration history and recovery path.
      Compare fresh installs and upgrades from existing databases for equivalent
      schemas, permissions and data. Document any migrations that must remain.
- [ ] Run `npm run check`, `npm test`, disposable PostgreSQL integration tests,
      the full browser suite, Paddle sandbox journeys, fake generation workflows
      and production builds for Lab and Engine. Verify fresh install, upgrade
      and rollback on isolated databases.

### Final capacity test with 10,000 concurrent users overall

- [ ] Run after cleanup and functional verification on isolated infrastructure
      matching the intended server sizes, replica counts, database pool limits
      and worker configuration. Give each visitor separate cookies and storage.
      Use distinct synthetic accounts for signed-in users. Never load-test shared production data, real payment
      services, external login providers or paid generation endpoints.
- [ ] Count signed-out visitors and signed-in users together. Run guest-heavy,
      balanced and signed-in-heavy scenarios. Record the split for each run.
      Count a visitor who signs in once, even across multiple tabs.
- [ ] Exercise signed-out browsing on Home, Explore, model pages, Pricing and
      Help. Include media previews, cold and warm caches, sign-in prompts and
      transitions into authenticated sessions. Verify private actions stay
      protected and cached responses never expose account data.
- [ ] Verify signed-in browser journeys with new, returning, funded and
      zero-balance accounts. Include simultaneous tabs, token expiry, refresh,
      sign-out and account switching. Check private data isolation under load.
- [ ] Ramp through 100, 1,000, 5,000 and 10,000 concurrent users. Sustain
      10,000 total for at least 30 minutes per scenario with realistic pauses between actions.
      Mix browsing, favorites, uploads, selection, generation, status polling,
      billing history, simulated top-ups, downloads and deletion. Record the
      mix, requests per second, jobs per minute and concurrent renders.
- [ ] Exercise login and refresh bursts, slow dependencies, worker restarts
      and traffic spikes. Measure API and database latency, pool waits, CPU,
      memory, storage throughput, queue age, retries and time to drain.
      Confirm the load generators can sustain the requested volume.
- [ ] Before running, set numeric pass limits for p95 and p99 response times,
      error rates, queue wait, job completion and recovery. Require zero
      cross-account leaks, duplicate charges, lost accepted jobs or unexplained
      balance differences. Reconcile every hold after the queue drains.
- [ ] Publish a capacity report for the final revision with measured results,
      bottlenecks, resource headroom and external provider quota requirements.
      Block release if the target is missed. Tune and repeat until it passes.

- [ ] Compare cold and warm Redis performance at the target load. Simulate
      Redis failure and recovery. Verify bounded database load, continued
      service for critical actions and correct balances and job outcomes.

### Final sign-off

- [ ] Attach results for all nine production guarantees, the zero-downtime
      rehearsal, SEO and GEO, accessibility and analytics to the final revision.
- [ ] Fix failures and rerun the full verification on the final revision.
      Record results, skipped checks and blockers. Report completion only
      when all required checks pass and no launch blockers remain.

## 13. After launch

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
