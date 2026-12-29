import furnishedRoom from "~/public/studio/guides/orbital-furnished.webp";
import { useImageGuide } from "./use-image-guide";
import { MENU_ASSET_TILT } from "./guide-constants";
import Image from "next/image";
import { motion, useMotionValue, animate } from "motion/react";
import { useRef, useState } from "react";
import { CheckIcon, EyeIcon, ArrowCounterClockwiseIcon } from "@phosphor-icons/react/ssr";
// Keep the bonsai fade within the left 30%. The hologram starts at 31% so their shadows never overlap.
const details = [
  { id: "halo", label: "Halo", x: 50, y: 16, mask: "linear-gradient(black 26%, transparent 32%)" },
  { id: "bonsai", label: "Bonsai", x: 13, y: 56, mask: "linear-gradient(to right, black 25%, transparent 30%)" },
  { id: "pod", label: "Pod", x: 84, y: 60, mask: "linear-gradient(to left, black 27%, transparent 30%)" },
  {
    id: "hologram",
    label: "Hologram",
    x: 50,
    y: 64,
    mask: "radial-gradient(ellipse 19% 48% at 50% 79%, black 79%, transparent)",
  },
] as const;
const root = "/studio/guides/";
const thumbnailTilts = ["-12deg", "8deg", "-8deg", "12deg"] as const;
const previewDetails = details.filter(({ id }) => id !== "pod");
const roomThumbnail = (id: string) => root + "menu-" + id + ".webp";
const shift = (point: number) => 50 - Math.max(25, Math.min(75, point));

export function RoomGuide() {
  const [manual, setSelected] = useState<string[] | null>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const room = useRef<HTMLButtonElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const gesture = useRef<{ pointer: number; x: number; y: number; active: boolean } | null>(null);
  const suppressClick = useRef(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opacity = useMotionValue(0);
  const { stage, frame, reduced } = useImageGuide(
    details.length * 2 + 1,
    roomInterval,
    ready && manual === null,
    false,
  );
  const selected = manual ?? details.slice(0, reduced ? details.length : Math.floor(frame / 2)).map((item) => item.id);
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
            const pointX = e.detail ? ((e.clientX - box.left) * 100) / box.width : 50,
              pointY = e.detail ? ((e.clientY - box.top) * 100) / box.height : 50;
            const distances = details.map((item) => Math.hypot(item.x - pointX, item.y - pointY));
            setZoom(distances.indexOf(Math.min(...distances)));
          }}
        >
          <span
            className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-500"
            style={{
              transform: target ? "scale(2) translate(" + shift(target.x) + "%," + shift(target.y) + "%)" : "none",
            }}
          >
            <RoomLayers selected={selected} moving={moving} onReady={() => setReady(true)} />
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
          <ArrowCounterClockwiseIcon weight="bold" className="size-5" />
        </button>
        {moving && <Pickup moving={moving} index={Math.floor(frame / 2)} />}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-1.5 sm:gap-3">
        {details.map(({ id, label }, index) => {
          const on = selected.includes(id);
          return (
            <div key={id} className={dragging === id ? "relative z-10" : "relative"}>
              <button
                type="button"
                aria-label={label}
                onPointerDownCapture={() => {
                  suppressClick.current = false;
                }}
                aria-pressed={on}
                className="block w-full select-none rounded-lg"
                onClick={(event) => {
                  if (event.detail && suppressClick.current) return;
                  setSelected(on ? selected.filter((item) => item !== id) : [...selected, id]);
                  if (target) setZoom(on ? null : index);
                }}
              >
                <span
                  data-sheet-drag-ignore
                  className="relative block cursor-pointer touch-none rounded-lg"
                  onPointerDown={(event) => {
                    if (!event.isPrimary || event.button !== 0) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    gesture.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, active: false };
                  }}
                  onPointerMove={(event) => {
                    const start = gesture.current;
                    if (!start || start.pointer !== event.pointerId) return;
                    const dx = event.clientX - start.x,
                      dy = event.clientY - start.y;
                    if (!start.active) {
                      if (Math.hypot(dx, dy) < 6) return;
                      start.active = true;
                      suppressClick.current = true;
                      setSelected(selected);
                      setZoom(null);
                      setDragging(id);
                      opacity.jump(1);
                    }
                    x.jump(dx);
                    y.jump(dy);
                  }}
                  onLostPointerCapture={() => {
                    if (gesture.current?.active) setDragging(null);
                    gesture.current = null;
                  }}
                  onPointerCancel={() => {
                    gesture.current = null;
                    setDragging(null);
                  }}
                  onPointerUp={(event) => {
                    const start = gesture.current;
                    if (!start || start.pointer !== event.pointerId) return;
                    gesture.current = null;
                    if (!start.active) return;
                    const box = room.current?.getBoundingClientRect();
                    const { clientX, clientY } = event;
                    const drop =
                      box && clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom;
                    if (drop && !on) setSelected([...selected, id]);
                    if (reduced) {
                      setDragging(null);
                      return;
                    }
                    const from = event.currentTarget.getBoundingClientRect();
                    const toX = drop ? box.left + (box.width * details[index].x) / 100 - from.left - from.width / 2 : 0;
                    const toY = drop ? box.top + (box.height * details[index].y) / 100 - from.top - from.height / 2 : 0;
                    const transition = { duration: 0.26, ease: "easeOut" as const };
                    animate(x, toX, transition);
                    animate(y, toY, transition);
                    animate(opacity, 0, { ...transition, onComplete: () => setDragging(null) });
                  }}
                >
                  <Image
                    width={320}
                    height={256}
                    unoptimized
                    draggable={false}
                    alt=""
                    style={{ rotate: thumbnailTilts[index] }}
                    className="pointer-events-none aspect-5/4 w-full rounded-lg object-cover"
                    src={roomThumbnail(id)}
                  />
                  {on && (
                    <CheckIcon
                      aria-hidden
                      weight="bold"
                      className="pointer-events-none absolute right-1 top-1 size-4 text-success"
                    />
                  )}
                  {dragging === id && (
                    <motion.span
                      aria-hidden
                      style={{ x, y, opacity, backgroundImage: "url(" + root + id + ".webp)" }}
                      initial={{ scale: 1 }}
                      animate={{ scale: reduced ? 1 : 0.78 }}
                      transition={{ duration: 0.16, ease: "easeOut" }}
                      className="pointer-events-none absolute inset-0 bg-contain bg-center bg-no-repeat drop-shadow-lg"
                    />
                  )}
                </span>
              </button>
              <button
                type="button"
                aria-label={"Zoom " + label}
                aria-pressed={zoom === index}
                className="mx-auto mt-3 grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground aria-pressed:text-foreground disabled:invisible"
                aria-hidden={!on}
                disabled={!on || dragging === id}
                onClick={() => setZoom(zoom === index ? null : index)}
              >
                <EyeIcon aria-hidden weight="bold" className="size-5" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

type Detail = (typeof details)[number];

const previewOffset = (index: number) => (index === 1 ? "3cqw" : index === 2 ? "1cqw" : "2cqw");

function Pickup({ moving, index, mini = false }: { moving: Detail; index: number; mini?: boolean }) {
  const origin = ((index + 0.5) * 100) / (mini ? previewDetails.length : details.length);
  return (
    <span
      key={moving.id}
      data-mini={mini || undefined}
      aria-hidden="true"
      className="pointer-events-none absolute z-2 w-[18%] data-mini:w-[28%] -translate-x-1/2 -translate-y-1/2 motion-safe:animate-room-pickup [--pickup-offset:calc(10cqw+0.775rem)] sm:[--pickup-offset:calc(10cqw+0.55rem)]"
      style={
        {
          left: origin + "%",
          top: mini ? "calc(87% + " + previewOffset(index) + ")" : "calc(100% + var(--pickup-offset))",
          "--drop-x": moving.x - origin + "cqw",
          "--drop-y": mini
            ? "calc(" + (moving.y * 0.5625 - 52.2) + "cqw - " + previewOffset(index) + ")"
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
        className={"aspect-5/3 w-full object-contain drop-shadow-lg"}
      />
    </span>
  );
}

function RoomLayers({
  selected,
  moving,
  onReady,
  mini = false,
}: {
  selected: string[];
  moving?: Detail | null;
  onReady: () => void;
  mini?: boolean;
}) {
  const sizes = mini ? "270px" : "(max-width: 700px) 180vw, 1344px";
  return (
    <>
      <Image fill sizes={sizes} src={root + "orbital.webp"} alt="" />
      {details.map(({ id, mask }, index) => {
        const active = selected.includes(id) || moving?.id === id;
        return (
          <span
            key={id}
            className="absolute inset-0 motion-safe:transition-opacity motion-safe:duration-500"
            style={{
              maskImage: mask,
              opacity: active ? 1 : 0,
              transitionDelay: moving?.id === id ? "760ms" : undefined,
            }}
          >
            <Image
              fill
              sizes={sizes}
              draggable={false}
              alt=""
              src={furnishedRoom}
              onLoad={index === 0 ? onReady : undefined}
            />
          </span>
        );
      })}
    </>
  );
}

const roomInterval = { first: 100, repeat: 1200 };

export function RoomPreview() {
  const [ready, setReady] = useState(false);
  const { stage, frame, reduced } = useImageGuide(previewDetails.length * 2 + 1, roomInterval, ready, false);
  const index = reduced ? previewDetails.length : Math.floor(frame / 2);

  const moving = frame % 2 ? previewDetails[index] : null;
  const selected = ["pod", ...previewDetails.slice(0, index).map((item) => item.id)];
  return (
    <section ref={stage} className="@container relative size-full">
      <div className="absolute inset-x-0 top-0 h-[79%] overflow-hidden rounded-2xl">
        <div className="relative aspect-video w-full">
          <RoomLayers mini selected={selected} moving={moving} onReady={() => setReady(true)} />
        </div>
      </div>
      <div className="absolute inset-x-0 top-[87%] grid -translate-y-1/2 grid-cols-3 drop-shadow-lg">
        {previewDetails.map(({ id }, index) => (
          <Image
            key={id}
            style={{ translate: "0 " + previewOffset(index) }}
            src={roomThumbnail(id)}
            width={320}
            height={256}
            unoptimized
            alt=""
            className={`justify-self-center aspect-[11/6] w-[92%] rounded-md object-cover shadow-lg shadow-black/60 ${MENU_ASSET_TILT}`}
          />
        ))}
      </div>
      {moving && <Pickup mini moving={moving} index={index} />}
    </section>
  );
}
