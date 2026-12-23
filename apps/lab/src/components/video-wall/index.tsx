"use client";

import { useEffect, useState } from "react";
import { wallColumnDuration } from "./utils";
import { useWallColumnCount, useWallLive } from "./hooks";
import { WALL_COLUMN_VISIBILITY, WALL_NARROW_COLUMNS, WALL_REPEAT_DELAY_MS } from "./constants";
import type { VideoWallProps } from "./types";
import { VideoWallTile } from "./video-wall-tile";

export function VideoWall({ columns = [] }: VideoWallProps) {
  const live = useWallLive();
  const columnCount = useWallColumnCount(columns.length);
  const visible = columns.slice(0, columnCount);
  const [repeatLive, setRepeatLive] = useState(false);

  // The repeated copy exists for the seam only; it waits for the first pass so
  // it never competes for connections with the tiles already on screen.
  useEffect(() => {
    if (!live) return;

    const timer = window.setTimeout(() => setRepeatLive(true), WALL_REPEAT_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [live]);

  return (
    // Decorative: every clip appears twice for the seamless loop, and the
    // gallery below lists the same work with real links.
    <div aria-hidden className="relative h-full w-full overflow-hidden">
      <div className="absolute inset-0 flex justify-center">
        <div className="flex w-full gap-gallery px-gallery sm:gap-2 sm:px-4">
          {visible.map((column, columnIndex) => (
            // `self-start` keeps the column at its content height: the loop
            // slides it exactly one repeat, and a stretched column would make
            // `-50%` shorter than the repeat and jump at the seam.
            <div
              key={columnIndex}
              className={`wall-column flex min-w-0 flex-1 flex-col self-start ${
                WALL_COLUMN_VISIBILITY[columnIndex] ?? ""
              }`}
              style={{
                animationDuration: `${wallColumnDuration(columnIndex, visible.length)}s`,
              }}
            >
              {[0, 1].map((repeat) => (
                <div key={repeat} className="wall-column-group">
                  {column.map((item, index) => (
                    <VideoWallTile
                      key={`${repeat}-${item.id}-${index}`}
                      item={item}
                      live={live && (repeat === 0 || repeatLive)}
                      preload={repeat === 0 && columnIndex === 0 && index === 0 ? "auto" : "none"}
                      priority={repeat === 0 && index === 0 && columnIndex < WALL_NARROW_COLUMNS}
                      firstPass={repeat === 0}
                    />
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
