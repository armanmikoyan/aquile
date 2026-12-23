/**
 * Columns visible per breakpoint. The wall renders only these, so a phone never
 * mounts the columns that sit off-screen to the left and right of it.
 */
export const WALL_COLUMN_QUERIES = [
  { query: "(min-width: 1024px)", count: 5 },
  { query: "(min-width: 768px)", count: 4 },
] as const;

export const WALL_NARROW_COLUMNS = 2;

/**
 * Column visibility while the server markup is still on screen. The client
 * count then drops the columns entirely, but this keeps the first paint correct
 * even before hydration: five on desktop, four on tablet, two on phones.
 */
export const WALL_COLUMN_VISIBILITY = ["", "", "max-md:hidden", "max-md:hidden", "max-lg:hidden"] as const;

/** A longer animation duration means slower motion. */
export const WALL_SLOW_SECONDS = 16;
export const WALL_FAST_SECONDS = 10;

/** Wait for idle before mounting clips so posters own the first frame. */
export const WALL_IDLE_TIMEOUT_MS = 2000;

/** Fallback for browsers without requestIdleCallback. */
export const WALL_IDLE_FALLBACK_MS = 900;

/**
 * The wall paints every clip twice so the loop has no seam. The second copy is
 * below the fold at first paint, so mounting it straight away would make it
 * compete for the same six connections the visible tiles need — the duplicate
 * would be a second stream of the very file still downloading. It joins only
 * after the first pass has had the queue to itself, by which point its files
 * are cached and start without a fetch.
 */
export const WALL_REPEAT_DELAY_MS = 4000;

export const WALL_TILE_CLASS =
  "relative aspect-[3/4] w-full min-h-[max(calc((100svh_-_3rem)/3),10.5rem)] overflow-hidden rounded-sm sm:min-h-[max(calc((100svh_-_4rem)/3),10.5rem)] sm:rounded-2xl lg:aspect-[23/30]";
