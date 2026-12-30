import type { CSSProperties, ReactNode } from "react";
import { aspectRatioNumber } from "@/lib/site/utils";

type Cell = { id: string; aspect: string; content: ReactNode };

// Compute offsets in column widths plus gutters, so the browser can resize
// without waiting for measurements or changing the placement of earlier cards.
function layout(cells: Cell[], count: number) {
  const columns = Array.from({ length: count }, () => ({ height: 0, items: 0 }));
  const offset = (height: number, gaps: number) => `calc(${height} * var(--tile) + ${gaps} * var(--gutter))`;
  const positions = cells.map(({ aspect }) => {
    const shortest = columns.reduce((a, b) => (a.height <= b.height ? a : b));
    const x = columns.indexOf(shortest);
    const position = `${offset(shortest.height, shortest.items)} auto auto ${offset(x, x)}`;
    shortest.height += 1 / aspectRatioNumber(aspect);
    shortest.items++;
    return position;
  });
  const height = columns.map((column) => offset(column.height, Math.max(0, column.items - 1)));
  return { positions, height: `max(${height.join(", ")})` };
}

export function ImageRows({ cells, video = false }: { cells: Cell[]; video?: boolean }) {
  const mobile = layout(cells, 2);
  const tablet = layout(cells, 3);
  const desktop = layout(cells, video ? 4 : 5);

  return (
    <div className="@container">
      <div
        className={`relative [--gutter:var(--spacing-gallery)] sm:[--gutter:0.5rem] [--cols:2] [--tile:calc((100cqw-(var(--cols)-1)*var(--gutter))/var(--cols))] h-(--mobile) ${
          video
            ? "@min-[45rem]:[--cols:3] @min-[68rem]:[--cols:4] @min-[45rem]:h-(--tablet) @min-[68rem]:h-(--desktop)"
            : "sm:[--cols:3] lg:[--cols:5] sm:h-(--tablet) lg:h-(--desktop)"
        }`}
        style={{ "--mobile": mobile.height, "--tablet": tablet.height, "--desktop": desktop.height } as CSSProperties}
      >
        {cells.map(({ id, aspect, content }, index) => (
          <div
            key={id}
            className={`absolute w-(--tile) inset-(--mobile) ${
              video
                ? "@min-[45rem]:inset-(--tablet) @min-[68rem]:inset-(--desktop)"
                : "sm:inset-(--tablet) lg:inset-(--desktop)"
            }`}
            style={
              {
                height: `calc(var(--tile) / ${aspectRatioNumber(aspect)})`,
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
