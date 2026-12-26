"use client";

import { useRef, useState, type ReactNode } from "react";
import { cn } from "cn";

export function HomeModelCarousel({ names, children }: { names: string[]; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  return (
    <div role="region" aria-label="Top models" className="relative min-w-0 lg:contents">
      <div
        ref={track}
        className="flex gap-2 max-sm:relative max-sm:snap-x max-sm:snap-mandatory max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:no-scrollbar max-sm:motion-safe:scroll-smooth sm:max-lg:absolute sm:max-lg:inset-0 sm:max-lg:flex-col sm:max-lg:overflow-y-auto lg:grid lg:grid-cols-3 lg:grid-rows-2 lg:overflow-visible"
        onScroll={({ currentTarget }) => {
          const step = (currentTarget.children[1] as HTMLElement | undefined)?.offsetLeft;
          if (step) setActive(Math.max(0, Math.min(names.length - 1, Math.round(currentTarget.scrollLeft / step))));
        }}
      >
        {children}
      </div>
      {names.length > 1 && (
        <div className="flex justify-center pt-1 sm:hidden">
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
