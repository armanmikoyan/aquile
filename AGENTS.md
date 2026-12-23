# Agent instructions

Read these in order before changing anything:

1. [`README.md`](./README.md) — the product and how to run it.
2. [`ARCHITECTURE.md`](./ARCHITECTURE.md) — repository shape, layers and
   conventions; the source of truth.
3. [`ROADMAP.md`](./ROADMAP.md) — what is done and what comes next.
4. [`architecture.excalidraw`](./architecture.excalidraw) — the product design.

Rules live in [`ARCHITECTURE.md`](./ARCHITECTURE.md); this file covers how to
work.

- For Next.js APIs and conventions, read `node_modules/next/dist/docs/` first;
  this version differs from older releases.
- Keep features in `apps/lab/src/components` and respect the import boundaries
  in `ARCHITECTURE.md`, including type-only imports. If a shared contract
  changes, also run the engine tests.
- Before calling work done: `npm run check` and `npm run build`.

## Design system

The visual system lives in `apps/lab/src/app/globals.css` and is the only
source of truth for colour, type and radius. Never invent a one-off style.

- Use the color tokens in `globals.css` directly. Navigation uses `bg-background`,
  panels use `bg-surface`, and fields use `bg-surface-inset`. Media placeholders
  and menus share `bg-surface-raised`. Floating menus add `shadow-floating`.
  Use `bg-surface-hover` for interaction states. Keep text fields outline-free
  and show focus through the field background and caret.
- Fonts are Geist (`font-sans`) and Outfit (`font-heading`) only.
- Studio reference slots use the same clickable tile for optional and required
  inputs. Keep the whole tile interactive, including when no media is attached.
- Mobile sheets must share the Assets viewer's drag handling. Allow a pull
  from the sheet body, not just the handle, and let scrollable content scroll first.
- Give each loading tile or text bar its own `skeleton-pulse` class. Keep the surrounding layout stable.
- No decorative gradients or borders. Functional media scrims may fade to
  transparent, and separators are allowed where surface tone and spacing are
  not enough (nav/sidebar edges, table rows, settings, help, dropzones, focus
  and selection). Use `border-border` and `ring-foreground` for those.
- If a component needs a new value, add it to `globals.css` once and reuse it.
  Never patch the design system locally.

Skills live in [`.agents/skills`](./.agents/skills).
