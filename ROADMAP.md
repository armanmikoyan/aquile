# Wildscape roadmap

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
