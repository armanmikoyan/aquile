import type { ReactNode } from "react";
import { aspectRatioNumber } from "@/lib/site/utils";

type Cell = { id: string; aspect: string; content: ReactNode };

// Finish each page on a full row so appending more images never leaves
// a hole under a shorter column. Spread the remainder across the rows.
export function ImageRows({ cells }: { cells: Cell[] }) {
  const rows = Math.ceil(cells.length / 5);
  const boundary = (row: number) => Math.ceil((row * cells.length) / rows);

  return (
    <div className="flex flex-col gap-gallery sm:gap-2">
      {Array.from({ length: rows }, (_, i) => {
        const group = cells.slice(boundary(i), boundary(i + 1));
        const split = group.length >= 4 ? 2 : 3;
        return (
          <div key={group[0].id} className="flex flex-col gap-gallery sm:gap-2 lg:flex-row">
            {[group.slice(0, split), group.slice(split)]
              .filter((row) => row.length)
              .map((row) => (
                <div key={row[0].id} className="flex gap-gallery sm:gap-2 lg:contents">
                  {row.map(({ id, aspect, content }) => (
                    <div
                      key={id}
                      className="relative min-w-0 basis-0"
                      style={{ flexGrow: 10 * aspectRatioNumber(aspect), aspectRatio: aspect }}
                    >
                      {content}
                    </div>
                  ))}
                </div>
              ))}
          </div>
        );
      })}
    </div>
  );
}
