"use client";

import { cn } from "cn";

import { Skeleton } from "@/ui/skeleton";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowCounterClockwiseIcon as RotateCcw,
  CpuIcon as Cpu,
  StackIcon as Stack,
  CropIcon as Crop,
  DownloadSimpleIcon as Download,
  ClockIcon as Clock,
  PlayIcon as Play,
  TrashIcon as Trash,
  XIcon as X,
} from "@phosphor-icons/react/ssr";
import { useLoginHref, useSessionUser } from "@/components/auth/hooks";
import { Link } from "@/components/link";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { assetKey, assetDownloadSource } from "@/lib/media/utils";
import { MediaPoster } from "@/components/media-poster";
import { ReferenceHoverVideo } from "@/components/media-reference/hover-video";
import {
  REFERENCE_MENTION_CLASS,
  ReferencePreview,
  useReferenceHover,
  type HoveredReference,
} from "@/components/media-reference/preview";
import { aspectLabel } from "@/lib/site/utils";
import { Button } from "@/ui/button";
import { DialogDescription, DialogTitle } from "@/ui/dialog";
import { getAssetGeneration } from "@/lib/media/client";
import { removeAsset } from "./actions";
import { useMarkAssetRemoved } from "./removed";
import { cleanPrompt, rebuildHref } from "./recreate";
import { MEDIA_VIEWER_COPY } from "./constants";
import type { AssetGeneration, MediaInfoProps } from "./types";
import type { MediaItem, MediaKind } from "@/lib/media/types";

const KIND_NOUNS: Record<MediaKind, string> = { image: "Image", video: "Video", audio: "Audio" };

type ViewerReference = {
  label: string;
  role: string;
  asset: MediaItem;
};

function ReferenceThumb({ reference }: { reference: ViewerReference }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      data-testid="reference-thumb"
      aria-label={reference.role.replaceAll("_", " ")}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-lg border border-transparent bg-surface-raised sm:w-24"
    >
      <MediaPoster item={reference.asset} alt={reference.label} sizes="96px" />
      {reference.asset.kind === "video" && hovered ? <ReferenceHoverVideo asset={reference.asset} /> : null}
      {reference.asset.kind === "video" ? (
        <span
          className={`pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-200 motion-reduce:transition-none ${hovered ? "opacity-0" : "opacity-100"}`}
        >
          <span className="grid size-7 place-items-center rounded-full border border-transparent bg-background/45 text-foreground backdrop-blur-sm">
            <Play weight="fill" className="size-3.5 fill-current" />
          </span>
        </span>
      ) : null}
    </div>
  );
}

function referenceItem(input: AssetGeneration["inputs"][number], label: string): MediaItem {
  const fallbackSrc = `/api/media/${encodeURIComponent(input.assetId)}`;
  const kind = input.kind ?? "image";
  const src = input.url ?? fallbackSrc;

  return {
    id: input.assetId,
    assetId: input.assetId,
    title: label,
    prompt: "",
    kind,
    category: "Abstract",
    src,
    poster: kind === "image" ? src : undefined,
    fallbackSrc,
    aspect: "1 / 1",
    model: "",
    cost: 0,
    createdAt: "",
  };
}

function buildReferences(generation: AssetGeneration | null): ViewerReference[] {
  if (!generation) return [];

  const counts: Record<MediaKind, number> = { image: 0, video: 0, audio: 0 };

  return generation.inputs.flatMap((input) => {
    if (!input.kind) return [];

    counts[input.kind] += 1;

    const label = `@${KIND_NOUNS[input.kind]} ${counts[input.kind]}`;

    return [{ label, role: input.role, asset: referenceItem(input, label) }];
  });
}

function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 text-xs">
      <dt className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="min-w-0 wrap-anywhere text-right font-medium tabular-nums text-foreground">{value || "—"}</dd>
    </div>
  );
}

export function MediaInfo({ item, favorite, onFavoriteChange, onClose }: MediaInfoProps) {
  const { user, loading: sessionLoading } = useSessionUser();
  const loginHref = useLoginHref();
  const downloadIcon = <Download weight="bold" className="size-5" />;
  const markRemoved = useMarkAssetRemoved();
  const { hovered, setHovered } = useReferenceHover();
  const generated = Boolean(item.assetId && item.origin === "generated");
  // Library assets carry no generation price, so a zero placeholder isn't a free render.
  const inlineGeneration = item.generation ?? null;
  const [generation, setGeneration] = useState<AssetGeneration | null>(inlineGeneration);
  const [generationLoading, setGenerationLoading] = useState(generated && !inlineGeneration);
  const [confirming, setConfirming] = useState(false);
  const compactHeader = item.kind === "image" && !confirming;
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const owned = Boolean(item.assetId && item.origin);

  useEffect(() => {
    if (!generated || !item.assetId || inlineGeneration) return;

    let active = true;

    void getAssetGeneration(item.assetId).then((assetGeneration) => {
      if (!active) return;

      setGeneration(assetGeneration);
      setGenerationLoading(false);

      return undefined;
    });

    return () => {
      active = false;
    };
  }, [generated, inlineGeneration, item.assetId]);

  const thumbnail = !item.origin && item.kind === "video" && !generation ? item.referenceThumbnail : undefined;
  const task = generation?.task ?? generation?.settings?.task;
  const feature = task
    ? task
        .split("_")
        .map((word) => (word === "to" ? word : word.charAt(0).toUpperCase() + word.slice(1)))
        .join(" ")
    : item.origin || generation || item.kind === "audio"
      ? null
      : item.kind === "image"
        ? "Text to Image"
        : thumbnail
          ? "Image to Video"
          : "Text to Video";
  const references = useMemo<ViewerReference[]>(() => {
    if (!thumbnail) return buildReferences(generation);
    return [
      {
        label: "@Image 1",
        role: "reference_image",
        asset: {
          id: thumbnail,
          kind: "image",
          src: thumbnail,
          poster: thumbnail,
          title: "Image 1",
          category: item.category,
          aspect: "1 / 1",
          prompt: "",
          model: "",
          cost: 0,
          createdAt: item.createdAt,
        },
      },
    ];
  }, [generation, thumbnail, item.category, item.createdAt]);
  const referenceByLabel = useMemo(
    () => new Map(references.map((reference) => [reference.label, reference])),
    [references],
  );
  const prompt = generation?.prompt ?? cleanPrompt(item.prompt);
  const promptParts = useMemo(
    () =>
      prompt.split(/(@(?:Image|Video|Audio) \d+)/g).map((part) => ({
        part,
        reference: referenceByLabel.get(part),
      })),
    [prompt, referenceByLabel],
  );

  async function remove() {
    if (!item.assetId || removing) return;

    setRemoving(true);
    setError(null);

    const result = await removeAsset(item.assetId).catch(() => ({
      ok: false,
      message: MEDIA_VIEWER_COPY.removeFailed,
    }));

    if (!result.ok) {
      setRemoving(false);
      setError(result.message || MEDIA_VIEWER_COPY.removeFailed);
      return;
    }

    markRemoved(assetKey(item));
    onClose();
  }

  function hover(reference: ViewerReference, rect: DOMRect) {
    setHovered({ reference: { asset: reference.asset }, rect } satisfies HoveredReference);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={cn("flex justify-end lg:px-4 lg:py-2", compactHeader && "lg:absolute lg:right-0 lg:top-2")}>
        <DialogTitle className="sr-only">{item.title || MEDIA_VIEWER_COPY.untitled}</DialogTitle>
        <DialogDescription className="sr-only">{prompt}</DialogDescription>
        <div className="flex shrink-0 items-center gap-1 max-lg:absolute max-lg:top-2 max-lg:right-4 max-lg:z-20">
          <Button
            variant="ghost"
            size="icon"
            aria-label={MEDIA_VIEWER_COPY.close}
            onClick={onClose}
            className="max-lg:size-10 text-foreground"
          >
            <X weight="regular" className="size-5" />
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "px-3 pb-2 lg:px-6 lg:pb-5 max-lg:[&_button]:h-control max-lg:[&_a]:h-control max-lg:[&_[data-size=icon]]:w-control",
          compactHeader && "lg:pt-4 lg:pr-16",
        )}
      >
        {confirming ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Button variant="destructive" className="flex-1" disabled={removing} onClick={() => void remove()}>
                <Trash weight="bold" className="size-5 lg:size-4" />
                {removing ? MEDIA_VIEWER_COPY.removing : MEDIA_VIEWER_COPY.confirmRemove}
              </Button>
              <Button variant="subtle" onClick={() => setConfirming(false)} disabled={removing}>
                {MEDIA_VIEWER_COPY.cancel}
              </Button>
            </div>
            {error ? <p className="text-xs text-danger">{error}</p> : null}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {item.kind !== "image" ? (
              <Button asChild className="flex-1">
                <Link href={rebuildHref(item, prompt)} onClick={onClose}>
                  <RotateCcw weight="bold" className="size-5 lg:size-4" />
                  {MEDIA_VIEWER_COPY.recreate}
                </Link>
              </Button>
            ) : null}
            <FavoriteButton
              assetId={assetKey(item)}
              item={item}
              favorite={favorite}
              onChange={onFavoriteChange}
              className="rounded-lg border-transparent bg-surface-inset hover:bg-surface-hover pointer-coarse:m-0 max-lg:size-control"
            />
            <Button
              asChild={!sessionLoading}
              disabled={sessionLoading}
              variant="subtle"
              size="icon"
              aria-label={MEDIA_VIEWER_COPY.download}
              className="border-transparent bg-surface-inset hover:bg-surface-hover"
            >
              {sessionLoading ? (
                downloadIcon
              ) : user ? (
                <a href={assetDownloadSource(assetKey(item))} download>
                  {downloadIcon}
                </a>
              ) : (
                <Link href={loginHref} onClick={onClose}>
                  {downloadIcon}
                </Link>
              )}
            </Button>
            {owned ? (
              <Button
                variant="subtle"
                size="icon"
                aria-label={MEDIA_VIEWER_COPY.remove}
                onClick={() => setConfirming(true)}
                className="border-transparent bg-surface-inset hover:bg-surface-hover"
              >
                <Trash weight="bold" className="size-5 lg:size-4" />
              </Button>
            ) : null}
          </div>
        )}
      </div>

      <div className="flex max-lg:group-data-[expanded=false]/details:overflow-clip min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 pb-3 sm:pb-5 [scrollbar-width:none] lg:px-6 [&::-webkit-scrollbar]:hidden">
        <div className="shrink-0">
          <p className="sr-only lg:not-sr-only lg:mb-1.5 supporting-label">{MEDIA_VIEWER_COPY.settings}</p>
          <dl className="grid gap-y-px rounded-xl bg-surface-inset px-3 py-1">
            {feature && <Detail icon={<Stack className="size-3.5" />} label="Feature" value={feature} />}
            <Detail
              icon={<Cpu className="size-3.5" />}
              label={
                !generation && !item.origin && !item.sourceModel?.trim() && item.model
                  ? "Suggested model"
                  : MEDIA_VIEWER_COPY.model
              }
              value={generation?.modelName || item.sourceModel?.trim() || item.model || "Unavailable"}
            />
            {item.kind !== "audio" && (
              <Detail
                icon={<Crop className="size-3.5" />}
                label={MEDIA_VIEWER_COPY.aspect}
                value={aspectLabel(item.aspect)}
              />
            )}
            {item.duration ? (
              <Detail icon={<Clock className="size-3.5" />} label={MEDIA_VIEWER_COPY.duration} value={item.duration} />
            ) : null}
          </dl>
        </div>

        {references.length > 0 ? (
          <div className="shrink-0">
            <p className="mb-1.5 supporting-label">{MEDIA_VIEWER_COPY.assets}</p>
            <div className="rounded-xl bg-surface-inset p-3">
              <div className="flex gap-2 overflow-x-auto overflow-y-hidden pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {references.map((reference) => (
                  <ReferenceThumb key={`${reference.asset.id}-${reference.label}`} reference={reference} />
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex min-h-32 flex-1 flex-col">
          <p className="mb-1.5 supporting-label">{MEDIA_VIEWER_COPY.prompt}</p>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-surface-inset p-3.5">
            <div className="min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {generationLoading ? (
                <div aria-hidden="true" className="space-y-2">
                  <Skeleton className="h-2.5 w-4/5 rounded-full" />
                  <Skeleton className="h-2.5 w-3/5 rounded-full" />
                </div>
              ) : (
                <p className="description-text whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  {prompt
                    ? promptParts.map(({ part, reference }, index) =>
                        reference ? (
                          <span
                            key={index}
                            className={REFERENCE_MENTION_CLASS}
                            onMouseEnter={(event) => hover(reference, event.currentTarget.getBoundingClientRect())}
                            onMouseLeave={() => setHovered(null)}
                          >
                            {part}
                          </span>
                        ) : (
                          <span key={index}>{part}</span>
                        ),
                      )
                    : MEDIA_VIEWER_COPY.noPrompt}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <ReferencePreview hovered={hovered} />
    </div>
  );
}
