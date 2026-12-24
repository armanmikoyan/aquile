"use client";

import { useRef, useState, type ReactNode } from "react";
import { cn } from "cn";

export function HomeModelCarousel({ names, children }: { names: string[]; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  return (
    <div role="region" aria-label="Top models" className="min-w-0 lg:contents">
      <div
        ref={track}
        className="relative flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain no-scrollbar motion-safe:scroll-smooth lg:grid lg:grid-cols-3 lg:overflow-visible"
        onScroll={({ currentTarget }) => {
          const step = (currentTarget.children[1] as HTMLElement | undefined)?.offsetLeft;
          if (step) setActive(Math.max(0, Math.min(names.length - 1, Math.round(currentTarget.scrollLeft / step))));
        }}
      >
        {children}
      </div>
      {names.length > 1 && (
        <div className="flex justify-center pt-1 lg:hidden">
          {names.map((name, index) => (
            <button
              key={index}
              type="button"
              aria-label={name}
              aria-current={active === index ? "true" : undefined}
              className="grid size-6 place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-brand"
              onClick={() => {
                const card = track.current?.children[index] as HTMLElement | undefined;
                if (card) track.current?.scrollTo({ left: card.offsetLeft });
              }}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full transition-colors",
                  active === index ? "bg-brand" : "bg-muted-foreground/50",
                )}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
