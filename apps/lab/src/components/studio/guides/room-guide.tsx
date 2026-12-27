import Image from "next/image";
import { useState } from "react";
import { MagnifyingGlassPlusIcon, MagnifyingGlassMinusIcon, CheckIcon, PlusIcon } from "@phosphor-icons/react/ssr";
const details = [
  { id: "pendant", label: "Pendant", x: 50, y: 12 },
  { id: "tree", label: "Olive tree", x: 18, y: 45 },
  { id: "chair", label: "Chair", x: 87, y: 70 },
  { id: "table", label: "Table", x: 53, y: 72 },
] as const;
const root = "/studio/guides/";
const shift = (point: number) => 50 - Math.max(25, Math.min(75, point));

export function RoomGuide() {
  const [selected, setSelected] = useState<string[]>([]);
  const [zoom, setZoom] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const target = zoom === null ? null : details[zoom];
  return (
    <>
      <button
        type="button"
        aria-label={target ? "Zoom out" : "Zoom into room"}
        className="relative block aspect-video w-full overflow-hidden rounded-xl bg-background"
        style={{ cursor: target ? "zoom-out" : "zoom-in" }}
        onClick={(e) => {
          if (target) {
            setZoom(null);
            return;
          }
          const box = e.currentTarget.getBoundingClientRect();
          const x = e.detail ? ((e.clientX - box.left) * 100) / box.width : 50,
            y = e.detail ? ((e.clientY - box.top) * 100) / box.height : 50;
          const distances = details.map((item) => Math.hypot(item.x - x, item.y - y));
          setZoom(distances.indexOf(Math.min(...distances)));
        }}
      >
        <span
          className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-500"
          style={{
            transform: target ? "scale(2) translate(" + shift(target.x) + "%," + shift(target.y) + "%)" : "none",
          }}
        >
          <Image
            width={3840}
            height={2160}
            sizes="(max-width: 700px) 180vw, 1344px"
            src={root + "room.webp"}
            alt=""
            className="absolute inset-0 size-full"
          />
          {/* Reveal the original photographed shadows by fading out the matching empty-room regions. */}
          {details.map(({ id }) => (
            <Image
              width={3840}
              height={2160}
              sizes="(max-width: 700px) 180vw, 1344px"
              key={id}
              src={root + "empty-room.webp"}
              alt=""
              className="absolute inset-0 size-full motion-safe:transition-opacity motion-safe:duration-500"
              style={{
                mask: "url(" + root + id + ".png) center / 100% 100% no-repeat",
                opacity: selected.includes(id) ? 0 : 1,
              }}
            />
          ))}
          <Image
            width={3840}
            height={2160}
            sizes="(max-width: 700px) 180vw, 1344px"
            src={root + "empty-room.webp"}
            alt=""
            className="absolute inset-0 size-full"
            style={{
              mask: "radial-gradient(ellipse 11% 8% at 75% 82%,black 53%,transparent 100%)",
              clipPath: "polygon(65% 76%,78.8% 76%,78.8% 80%,84.5% 80%,84.5% 92%,65% 92%)",
            }}
          />
          <Image
            width={3840}
            height={2160}
            sizes="(max-width: 700px) 180vw, 1344px"
            src={root + "empty-room.webp"}
            alt=""
            className="absolute inset-0 size-full"
            onLoad={() => setReady(true)}
            style={{ opacity: ready ? 0 : 1 }}
          />
        </span>
        {target && (
          <span className="absolute left-2 top-2 rounded-md bg-black/65 px-2 py-1 text-xs text-white">Zoom out</span>
        )}
      </button>
      <div className="mt-3 grid grid-cols-4 gap-1.5 sm:gap-3">
        {details.map(({ id, label }, index) => {
          const on = selected.includes(id),
            Zoom = zoom === index ? MagnifyingGlassMinusIcon : MagnifyingGlassPlusIcon,
            Mark = on ? CheckIcon : PlusIcon;
          return (
            <div key={id} className="relative">
              <button
                type="button"
                aria-label={label}
                aria-pressed={on}
                className="block w-full rounded-lg border border-transparent bg-surface-inset p-1 text-2xs text-muted-foreground hover:bg-surface-hover aria-pressed:border-brand aria-pressed:text-brand"
                onClick={() => {
                  setSelected((old) => (old.includes(id) ? old.filter((item) => item !== id) : [...old, id]));
                  if (target) setZoom(index);
                }}
              >
                <Image
                  width={300}
                  height={180}
                  unoptimized
                  alt=""
                  className="h-14 w-full rounded-md object-cover sm:h-20"
                  src={root + id + ".webp"}
                />
                <span className="flex min-h-7 items-center justify-center gap-1">
                  {label}
                  <Mark className="hidden size-3 @sm:block" />
                </span>
              </button>
              <button
                type="button"
                aria-label={"Zoom " + label}
                aria-pressed={zoom === index}
                className="absolute right-0 top-0 grid size-9 place-items-center"
                onClick={() => setZoom(zoom === index ? null : index)}
              >
                <Zoom className="size-6 rounded-md bg-black/65 p-1 text-white" />
              </button>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className="mt-2 h-9 rounded-lg px-3 text-label text-muted-foreground hover:bg-surface-hover disabled:opacity-50"
        disabled={!target && !selected.length}
        onClick={() => {
          setSelected([]);
          setZoom(null);
        }}
      >
        Reset room
      </button>
    </>
  );
}
