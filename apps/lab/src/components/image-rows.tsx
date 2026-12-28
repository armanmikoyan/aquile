import type { ReactNode } from "react";
import { aspectRatioNumber } from "@/lib/site/utils";

type Cell = { id: string; aspect: string; content: ReactNode };

// Equal-height justified rows. On narrow screens each group of five splits
// into two shorter rows so the portraits stay readable.
export function ImageRows({ cells }: { cells: Cell[] }) {
  return (
    <div className="columns-2 gap-gallery sm:flex sm:flex-col sm:gap-2">
      {Array.from({ length: Math.ceil(cells.length / 5) }, (_, i) => {
        const group = cells.slice(i * 5, i * 5 + 5);
        const split = group.length === 5 ? 2 : 3;
        return (
          <div key={group[0].id} className="contents sm:flex sm:flex-col sm:gap-2 lg:flex-row">
            {[group.slice(0, split), group.slice(split)]
              .filter((row) => row.length)
              .map((row) => (
                <div key={row[0].id} className="contents sm:flex sm:gap-2 lg:contents">
                  {row.map(({ id, aspect, content }) => (
                    <div
                      key={id}
                      className="relative min-w-0 max-sm:mb-gallery break-inside-avoid sm:basis-0"
                      style={{ flexGrow: aspectRatioNumber(aspect), aspectRatio: aspect }}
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
