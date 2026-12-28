import { useImageGuide } from "./use-image-guide";
import Image from "next/image";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import {
  MagnifyingGlassPlusIcon,
  MagnifyingGlassMinusIcon,
  ArrowCounterClockwiseIcon,
} from "@phosphor-icons/react/ssr";
const details = [
  { id: "pendant", label: "Pendant", x: 50, y: 12 },
  { id: "tree", label: "Olive tree", x: 18, y: 45 },
  { id: "chair", label: "Chair", x: 87, y: 70 },
  { id: "table", label: "Table", x: 53, y: 72 },
] as const;
const root = "/studio/guides/";
const shift = (point: number) => 50 - Math.max(25, Math.min(75, point));

export function RoomGuide() {
  const [manual, setSelected] = useState<string[] | null>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const room = useRef<HTMLButtonElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const { stage, frame, reduced } = useImageGuide(details.length * 2 + 3, 1200, ready && manual === null);
  const selected = manual ?? details.slice(0, Math.floor(frame / 2)).map((item) => item.id);
  const moving = manual === null && frame % 2 ? details[Math.floor(frame / 2)] : null;
  const target = zoom === null ? null : details[zoom];
  return (
    <section
      ref={stage}
      onClickCapture={() => {
        if (!manual) setSelected(selected);
      }}
    >
      <div className="@container relative">
        <button
          type="button"
          ref={room}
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
            <RoomLayers selected={selected} moving={moving} ready={ready} onReady={() => setReady(true)} />
          </span>
          {target && (
            <span className="absolute left-2 top-2 rounded-md bg-media-scrim/65 px-2 py-1 text-xs text-media-foreground">
              Zoom out
            </span>
          )}
        </button>
        <button
          type="button"
          aria-label="Reset room"
          title="Reset room"
          className="absolute right-2 top-2 grid size-9 place-items-center rounded-lg bg-media-scrim/65 text-media-foreground hover:bg-media-scrim/80 disabled:invisible"
          disabled={!target && !selected.length}
          onClick={() => {
            setSelected([]);
            setZoom(null);
          }}
        >
          <ArrowCounterClockwiseIcon className="size-5" />
        </button>
        {moving && <Pickup moving={moving} index={Math.floor(frame / 2)} />}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5 sm:gap-3">
        {details.map(({ id, label }, index) => {
          const on = selected.includes(id),
            Zoom = zoom === index ? MagnifyingGlassMinusIcon : MagnifyingGlassPlusIcon;
          return (
            <div key={id} className={dragging === id ? "relative z-10" : "relative"}>
              <button
                type="button"
                aria-label={label}
                aria-pressed={on}
                className="group block w-full select-none rounded-lg text-label font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:text-foreground @sm:text-xs"
                onClick={() => {
                  setSelected(on ? selected.filter((item) => item !== id) : [...selected, id]);
                  if (target) setZoom(index);
                }}
              >
                <motion.span
                  drag
                  dragMomentum={false}
                  dragSnapToOrigin
                  dragTransition={{ bounceStiffness: 520, bounceDamping: 38 }}
                  onDragStart={() => {
                    setSelected(selected);
                    setZoom(null);
                    setDragging(id);
                  }}
                  onDragEnd={(event) => {
                    setDragging(null);
                    const box = room.current?.getBoundingClientRect();
                    if (!box || event.type === "pointercancel") return;
                    const { clientX: x, clientY: y } = event;
                    if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom && !on) {
                      setSelected([...selected, id]);
                    }
                  }}
                  whileDrag={reduced ? undefined : { scale: 0.86, rotate: -2 }}
                  className="block touch-none cursor-grab overflow-hidden rounded-lg active:cursor-grabbing"
                  style={{ boxShadow: dragging === id ? "var(--shadow-floating)" : undefined }}
                >
                  <Image
                    width={300}
                    height={180}
                    unoptimized
                    draggable={false}
                    alt=""
                    className="pointer-events-none h-16 w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105 @sm:h-24"
                    src={root + id + ".webp"}
                  />
                </motion.span>
                <span className="mt-1.5 inline-block">
                  {label}
                  <span
                    aria-hidden
                    className="mx-auto mt-1 block h-0.5 w-4 scale-x-0 rounded-full bg-brand opacity-0 motion-safe:transition-[scale,opacity] motion-safe:duration-300 group-aria-pressed:scale-x-100 group-aria-pressed:opacity-100"
                  />
                </span>
              </button>
              <button
                type="button"
                aria-label={"Zoom " + label}
                aria-pressed={zoom === index}
                className="absolute right-0 top-0 grid size-9 place-items-center transition-opacity disabled:opacity-0"
                disabled={dragging === id}
                onClick={() => setZoom(zoom === index ? null : index)}
              >
                <Zoom className="size-6 rounded-md bg-media-scrim/65 p-1 text-media-foreground" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

type Detail = (typeof details)[number];

function Pickup({ moving, index, mini = false }: { moving: Detail; index: number; mini?: boolean }) {
  return (
    <span
      key={moving.id}
      aria-hidden="true"
      className="pointer-events-none absolute z-2 w-[18%] -translate-x-1/2 -translate-y-1/2 motion-safe:animate-room-pickup [--pickup-offset:2.75rem] @sm:[--pickup-offset:3.75rem]"
      style={
        {
          left: index * 25 + 12.5 + "%",
          top: mini ? "106%" : "calc(100% + var(--pickup-offset))",
          "--drop-x": moving.x - (index * 25 + 12.5) + "cqw",
          "--drop-y": mini
            ? (moving.y - 106) * 0.5625 + "cqw"
            : "calc(" + (moving.y - 100) * 0.5625 + "cqw - var(--pickup-offset))",
        } as React.CSSProperties
      }
    >
      <Image
        width={300}
        height={180}
        unoptimized
        alt=""
        src={root + moving.id + ".webp"}
        className="w-full rounded-lg shadow-xl"
      />
    </span>
  );
}

function RoomLayers({
  selected,
  moving,
  ready,
  onReady,
  mini = false,
}: {
  selected: string[];
  moving?: Detail | null;
  ready: boolean;
  onReady: () => void;
  mini?: boolean;
}) {
  return (
    <>
      {" "}
      <Image
        width={3840}
        height={2160}
        sizes={mini ? "270px" : "(max-width: 700px) 180vw, 1344px"}
        src={root + "room.webp"}
        alt=""
        className="absolute inset-0 size-full"
      />
      {/* Reveal the original photographed shadows by fading out the matching empty-room regions. */}
      {details.map(({ id }) => (
        <Image
          width={3840}
          height={2160}
          sizes={mini ? "270px" : "(max-width: 700px) 180vw, 1344px"}
          key={id}
          src={root + "empty-room.webp"}
          alt=""
          className="absolute inset-0 size-full motion-safe:transition-opacity motion-safe:duration-500"
          style={{
            mask: "url(" + root + id + ".png) center / 100% 100% no-repeat",
            opacity: selected.includes(id) || moving?.id === id ? 0 : 1,
            transitionDelay: moving?.id === id ? "760ms" : undefined,
          }}
        />
      ))}
      <Image
        width={3840}
        height={2160}
        sizes={mini ? "270px" : "(max-width: 700px) 180vw, 1344px"}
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
        sizes={mini ? "270px" : "(max-width: 700px) 180vw, 1344px"}
        src={root + "empty-room.webp"}
        alt=""
        className="absolute inset-0 size-full"
        onLoad={onReady}
        style={{ opacity: ready ? 0 : 1 }}
      />
    </>
  );
}

export function RoomPreview() {
  const [ready, setReady] = useState(false);
  const { stage, frame, reduced } = useImageGuide(details.length * 2 + 3, 1200, ready);
  const index = Math.floor(frame / 2);
  if (reduced) return <Image fill sizes="270px" src={root + "room.webp"} alt="" className="object-cover" />;
  const moving = frame % 2 ? details[index] : null;
  const selected = details.slice(0, index).map((item) => item.id);
  return (
    <section ref={stage} className="@container absolute inset-y-0 left-1/2 aspect-video -translate-x-1/2">
      <RoomLayers mini selected={selected} moving={moving} ready={ready} onReady={() => setReady(true)} />
      {moving && <Pickup mini moving={moving} index={index} />}
    </section>
  );
}
