import { Link } from "@/components/link";
import { cn } from "cn";
import type { MenuFeature } from "./types";

const BAR_COUNT = 22;
const COLUMN_CLASSES = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" } as const;

function barHeight(index: number, seed: number) {
  const wave = Math.abs(
    Math.sin(index * 0.9 + seed) * 0.55 +
      Math.sin(index * 0.37 + seed * 1.7) * 0.3 +
      Math.sin(index * 0.13 + seed * 2.3) * 0.15,
  );

  return Math.round(22 + wave * 78);
}

/** Deterministic per-bar timing so the row reads like live audio, not a sweep. */
function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;

  return x - Math.floor(x);
}

function barTiming(index: number, cardIndex: number) {
  const delay = hash(index + cardIndex * 37 + 1);
  const duration = 1300 + Math.round(hash(index + cardIndex * 17 + 11) * 600);

  return { animationDelay: `-${Math.round(delay * 1200)}ms`, animationDuration: `${duration}ms` };
}

/**
 * Audio gets its own preview language: each card carries its own glyph and its
 * own waveform, so the row reads as distinct sounds rather than one pattern
 * repeated. Image and video keep their still-frame previews.
 */
export function MegaMenuAudioPreviews({ features, onClose }: { features: MenuFeature[]; onClose: () => void }) {
  const cards = features.slice(0, 4);

  if (cards.length === 0) return null;

  return (
    <div className={cn("grid gap-2 p-4", COLUMN_CLASSES[cards.length as 1 | 2 | 3 | 4])}>
      {cards.map((feature, cardIndex) => {
        const Icon = feature.icon;

        return (
          <Link key={feature.name} href={feature.href} onClick={onClose} className="group block">
            <div className="flex aspect-[16/10] items-center gap-2 rounded-xl bg-surface-raised p-3 transition-[scale,background-color,border-color] duration-300 ease-out group-hover:scale-[1.03] hover:bg-surface-hover">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-secondary text-background transition-[scale] duration-200 group-hover:scale-105">
                <Icon weight="bold" className="size-4" strokeWidth={2} />
              </span>
              <span aria-hidden className="flex h-8 min-w-0 flex-1 items-center justify-between overflow-hidden">
                {Array.from({ length: BAR_COUNT }, (_, index) => (
                  <span
                    key={index}
                    className="audio-wave-bar w-[2px] shrink-0 rounded-full bg-brand-secondary/60"
                    style={{ height: `${barHeight(index, cardIndex * 2.7)}%`, ...barTiming(index, cardIndex) }}
                  />
                ))}
              </span>
            </div>
            <p className="mt-2 truncate px-0.5 text-center text-[0.8125rem] font-medium text-foreground">
              {feature.name}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
