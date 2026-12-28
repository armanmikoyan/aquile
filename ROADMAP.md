# Aquile roadmap

## Before launch

- [ ] Deploy Engine and its worker in the database region. Keep the Lab server
      nearby. Before opening traffic, measure warm database round trips, connection
      setup, pool waits and p95 navigation time under concurrent load. Compare with
      the development baseline of 356–495 ms per warm database round trip.
- [ ] Run `npm run catalog:sync` against the public index. Before enabling live
      generation, configure the worker’s Runware key and verify account access to
      the models offered for sale.

- [ ] After the favorites backfill and retirement of old Engine versions, verify
      migrated likes and drop the unused `media_assets.favorite` column and index.

- [ ] Load-test generation throughput, queue wait, memory and provider limits.
      Tune concurrency by workload and compare database plans on realistic data.
- [ ] Verify provider recovery, storage retries, notifications and billing
      against the staging services. Include worker restarts and webhook replay.
- [ ] Exercise sign-in, funding, uploads, generation, history and deletion in
      a seeded browser session. Check slow networks, expired sessions, empty
      results, responsive layouts, accessibility and reduced motion.
- [ ] Repeat the full visual UI audit on the release candidate.
  - [ ] Confirm every screen and component consistently follows the shared
        design system in `apps/lab/src/app/globals.css`. Resolve all remaining
        inconsistencies and one-off style overrides before launch. The only
        exception is the approved Pricing pack colors, gradients, borders
        and selection glow.
  - [ ] Review every public and signed-in screen on phones (including 320px),
        tablets and desktop. Check loading, empty, populated and error states
        with a seeded account, including Assets, history, settings and billing.
  - [ ] Compare typography, colors, contrast, spacing, alignment, icons,
        badges, media overlays and control sizes against the design system.
        Check touch targets, clipped text, wrapping and layout shifts.
  - [ ] Verify the Studio switcher stays full width on phones and tablets
        and keeps its height when changing tabs. Preserve cyan Home section
        headings, colorful Pricing packs and bold, slanted model badges.
  - [ ] Fix issues in priority order, then recheck each affected viewport.
        Capture matched before-and-after screenshots with an independent
        comparison toggle for each changed component.
- [ ] Verify owner isolation and rate limits. Monitor request latency, queue
      depth, settlement failures and cleanup retries.

## Product work

- [ ] Add price administration, margin checks and scheduled margin reporting.
- [ ] Add unread counts and bulk notification updates.
- [ ] Design programmatic access, revocation and OpenAPI documentation.
- [ ] Define consent-aware analytics for the creation flow.

## Launch blockers to remember

- Custom domain on the `static` R2 bucket, `R2_STATIC_PUBLIC_URL` (engine) and
  `STATIC_ASSETS_HOST` (lab).
- Supabase email limits: raise the send rate and lower the per-address interval
  (or custom SMTP) so the login burst works.
- Paddle live account: set `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET`,
  `PADDLE_PRODUCT_ID`, `PADDLE_ENVIRONMENT=production`, and the lab's
  `PADDLE_CLIENT_TOKEN` + `PADDLE_ENVIRONMENT=production`, point the webhook at
  `/api/billing/webhooks/paddle` (the lab forwards it to the engine), and set
  the product's default payment link to return to `/settings/billing`.
