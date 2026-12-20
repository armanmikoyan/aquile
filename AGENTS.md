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

- Use the tokens only: `background`, `surface`, `surface-inset`,
  `surface-raised`, `surface-hover`, `popover`, `border`, `muted`, `brand`,
  `danger` and `heart`. Content panels are `bg-surface`, chrome (nav/sidebar)
  is `bg-background`, fields and inset wells (dropdowns, prompt wells, tab
  rails, nested info cards) are `bg-surface-inset`, media thumbs and media
  skeletons are `bg-surface-raised`, hover is `bg-surface-hover`, and floating
  menus are `bg-surface-inset` with `shadow-2xl`. Never hardcode a hex, `bg-white/*`, `bg-black/*` or a new CSS
  variable in a component.
- Fonts are Inter (`font-sans`) and Space Mono (`font-mono`) only.
- No decorative gradients or borders. Functional media scrims may fade to
  transparent, and separators are allowed where surface tone and spacing are
  not enough (nav/sidebar edges, table rows, settings, help, dropzones, focus
  and selection). Use `border-border` and `ring-ring` for those.
- If a component needs a new value, add it to `globals.css` once and reuse it.
  Never patch the design system locally.

Skills live in [`.agents/skills`](./.agents/skills).
