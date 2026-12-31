# Aquile architecture

Aquile lets people create media, pay for generations and keep their work.
Lab owns the web experience. Engine owns user data and business decisions.

```text
Browser ── Lab ── Engine API ──── PostgreSQL
   │                  │               │
   └── Object storage │         Engine worker ── Generation providers
              │       │               │
              └───────┴───────────────┘
```

## Lab

- Routes compose features and decide which data the page needs.
- Components own features, including their state, interactions and loading layouts.
  Keep related experiences together. Home and the workspace share Studio's composer.
- UI primitives know nothing about product features. Shared application logic
  lives in the library and stays independent of components and routes.
- Show the stable layout immediately. Give each pending tile or control its
  own placeholder and preserve its dimensions as content arrives.

Public editorial content belongs to the release. Lab renders it exclusively from
shared site content and builds permanent media URLs directly from storage keys.
The public Aquile bucket is the default when no CDN override is set. Catalog and prices change independently.
Engine validates the price again when accepting a generation.

Keep account data scoped to its owner. Refresh affected views after mutations.
Request only the visible page, keep cursors opaque and poll only pending work.

## Engine

Engine is a modular monolith. Its API and worker share business modules and
a database. They can scale independently.

- Each module owns its business rules and writes to its own tables.
  Other modules call its public interface, including for shared types.
- Routes map HTTP methods and paths to handlers. Handlers translate requests
  and responses. Services coordinate business decisions. Repositories own SQL.
- Read-only projections may join related tables for a specific view. Keep
  ownership filters explicit and select only the data the caller needs.
- The module coordinating an operation can share a transaction with other
  modules through their public operations. Keep network calls outside it.
- Infrastructure provides storage, database access and scheduling. It has
  no product policy.

## Generation lifecycle

1. Engine validates the request, quotes it and reserves credit. A submission
   key identifies one intent. Only funded work becomes eligible to run.
2. Workers claim a bounded amount of work. Leases allow recovery after an
   interruption. A stale attempt cannot publish over the current attempt.
3. Successful completion publishes staged media and charges the reservation
   together. Failure releases the reservation with the status change.
4. Notification delivery can retry after commit. File removal is recorded
   durably so a storage outage cannot silently discard cleanup work.

## Shared boundaries

Applications depend on workspace packages through their public exports.
Contracts describe the data crossing application boundaries. Site content
describes the public catalog of editorial assets. Neither package depends
on an application.

See [README](README.md) for operation, [ROADMAP](ROADMAP.md) for planned work
and the [design board](architecture.excalidraw) for product intent.
