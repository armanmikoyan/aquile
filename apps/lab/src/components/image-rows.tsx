import type { CSSProperties, ReactNode } from "react";
import { aspectRatioNumber } from "@/lib/site/utils";

type Cell = { id: string; aspect: string; content: ReactNode };

// Compute offsets in column widths plus gutters, so the browser can resize
// without waiting for measurements or changing the placement of earlier cards.
function layout(cells: Cell[], count: number, balance: boolean) {
  const columns = Array.from({ length: count }, () => ({ height: 0, items: 0 }));
  const offset = (height: number, gaps: number) => `calc(${height} * var(--tile) + ${gaps} * var(--gutter))`;
  const placements = cells.map(({ aspect }) => {
    const shortest = columns.reduce((a, b) => (a.height <= b.height ? a : b));
    const x = columns.indexOf(shortest);
    const position = { x, top: shortest.height, index: shortest.items };
    shortest.height += 1 / aspectRatioNumber(aspect);
    shortest.items++;
    return { ...position, end: shortest.height };
  });
  if (balance && cells.length) {
    // Scale each column to the mean height, reserving its exact number of gutters.
    const used = Math.min(count, cells.length);
    const mean = columns.reduce((sum, column) => sum + column.height, 0) / used;
    const positions = placements.map(({ x, top, index, end }) => {
      const { height, items } = columns[x];
      const gaps = items - 1;
      const inset = (fraction: number, before: number) =>
        `calc(${fraction * 100}% + ${before - fraction * gaps} * var(--gutter))`;
      const above = inset(top / height, index);
      const below = inset((height - end) / height, gaps - index);
      return `${above} auto ${below} ${offset(x, x)}`;
    });
    return { positions, height: offset(mean, cells.length / used - 1) };
  }

  const positions = placements.map(({ x, top, index }) => `${offset(top, index)} auto auto ${offset(x, x)}`);
  const height = columns.map((column) => offset(column.height, Math.max(0, column.items - 1)));
  return { positions, height: `max(${height.join(", ")})` };
}

export function ImageRows({ cells, balance = false }: { cells: Cell[]; balance?: boolean }) {
  const mobile = layout(cells, 2, balance);
  const tablet = layout(cells, 3, balance);
  const desktop = layout(cells, 5, balance);

  return (
    <div className="@container">
      <div
        className="relative [--gutter:var(--spacing-gallery)] sm:[--gutter:0.5rem] [--cols:2] sm:[--cols:3] lg:[--cols:5] [--tile:calc((100cqw-(var(--cols)-1)*var(--gutter))/var(--cols))] h-(--mobile) sm:h-(--tablet) lg:h-(--desktop)"
        style={{ "--mobile": mobile.height, "--tablet": tablet.height, "--desktop": desktop.height } as CSSProperties}
      >
        {cells.map(({ id, aspect, content }, index) => (
          <div
            key={id}
            className="absolute w-(--tile) inset-(--mobile) sm:inset-(--tablet) lg:inset-(--desktop)"
            style={
              {
                aspectRatio: balance ? undefined : aspect,
                "--mobile": mobile.positions[index],
                "--tablet": tablet.positions[index],
                "--desktop": desktop.positions[index],
              } as CSSProperties
            }
          >
            {content}
          </div>
        ))}
      </div>
    </div>
  );
}
