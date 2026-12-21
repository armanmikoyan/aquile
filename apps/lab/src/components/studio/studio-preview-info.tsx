"use client";

import { useState } from "react";
import {
  ArrowCounterClockwiseIcon as RotateCcw,
  ClockIcon as Clock,
  CoinsIcon as Coins,
  CpuIcon as Cpu,
  CropIcon as Crop,
  DownloadSimpleIcon as Download,
  PlayIcon as Play,
  SpeakerHighIcon as SpeakerHigh,
  TrashIcon as Trash,
} from "@phosphor-icons/react/ssr";
import { assetKey, assetDownloadSource } from "@/lib/media/utils";
import { MediaPoster } from "@/components/media-poster";
import { ReferenceHoverVideo } from "@/components/media-reference/hover-video";
import { PricingIcon } from "@/components/sidebar/pricing-icon";
import { formatUSD } from "@/lib/billing/money";
import { Button } from "@/ui/button";
import { STUDIO_COPY } from "./constants";
import { REFERENCE_MENTION_CLASS, StudioReferencePreview, useReferenceHover } from "./studio-reference-preview";
import { formatDuration, referenceEntries, splitPromptReferences, type StudioReference } from "./utils";
import { aspectRatioLabel } from "@/lib/catalog/options";
import type { StudioRender, StudioScopedProps } from "./types";

function PreviewReference({ reference }: { reference: StudioReference }) {
  const [hovered, setHovered] = useState(false);
  const { asset } = reference;

  return (
    <div
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className="relative aspect-square w-14 shrink-0 overflow-hidden rounded-lg bg-surface-raised"
    >
      <MediaPoster item={asset} alt={asset.title} sizes="56px" />
      {asset.kind === "video" && hovered ? <ReferenceHoverVideo asset={asset} /> : null}
      {asset.kind === "video" ? (
        <span
          className={`pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-200 motion-reduce:transition-none ${
            hovered ? "opacity-0" : "opacity-100"
          }`}
        >
          <span className="grid size-7 place-items-center rounded-full bg-background/40 text-foreground backdrop-blur-sm">
            <Play weight="fill" className="size-3.5 fill-current" />
          </span>
        </span>
      ) : null}
    </div>
  );
}

function OptionRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="truncate text-foreground/90">{value}</span>
    </div>
  );
}

export function StudioPreviewInfo({
  studio,
}: StudioScopedProps<"activeRender" | "assets" | "presets" | "removeRender" | "reuseRender">) {
  const render = studio.activeRender;
  return render ? <RenderInfo key={render.id} render={render} studio={studio} /> : null;
}

function RenderInfo({
  studio,
  render,
}: StudioScopedProps<"activeRender" | "assets" | "presets" | "removeRender" | "reuseRender"> & {
  render: StudioRender;
}) {
  const { hovered, setHovered } = useReferenceHover();
  const [confirming, setConfirming] = useState(false);

  const item = render.output;
  const settings = render.settings;
  const price = formatUSD(render.price);
  const aspectLabel = aspectRatioLabel(settings.aspectRatio);
  const downloadSrc = item ? assetDownloadSource(assetKey(item)) : null;
  const references = referenceEntries(render.inputs, studio.assets, studio.presets);
  const referenceByLabel = new Map(references.map((reference) => [reference.label, reference]));

  const finished = render.status === "succeeded" || render.status === "failed";

  return (
    <div className="relative flex min-h-0 flex-col rounded-lg bg-surface p-4 xl:h-full xl:overflow-hidden">
      <div className="flex gap-2">
        {finished && confirming ? (
          <>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => {
                setConfirming(false);
                void studio.removeRender(render.id);
              }}
            >
              {STUDIO_COPY.preview.output.confirmRemove}
            </Button>
            <Button variant="subtle" onClick={() => setConfirming(false)}>
              {STUDIO_COPY.preview.output.cancel}
            </Button>
          </>
        ) : (
          <>
            {finished ? (
              <Button className="flex-1" onClick={() => studio.reuseRender(render)}>
                <RotateCcw weight="bold" className="size-4" />
                {STUDIO_COPY.preview.output.reuse}
              </Button>
            ) : null}
            {downloadSrc ? (
              <Button
                asChild
                variant="subtle"
                size="icon"
                aria-label={STUDIO_COPY.preview.download}
                className="border-transparent bg-surface-inset hover:bg-surface-hover"
              >
                <a href={downloadSrc} download>
                  <Download weight="bold" className="size-4" />
                </a>
              </Button>
            ) : null}
            {finished && render.generationId ? (
              <Button
                variant="subtle"
                size="icon"
                aria-label={STUDIO_COPY.preview.output.remove}
                onClick={() => setConfirming(true)}
                className="border-transparent bg-surface-inset hover:bg-surface-hover"
              >
                <Trash weight="bold" className="size-4" />
              </Button>
            ) : null}
          </>
        )}
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
        <div className="shrink-0">
          <p className="mb-1.5 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            {STUDIO_COPY.preview.output.settings}
          </p>
          <div className="space-y-2 rounded-lg bg-surface-inset p-3.5">
            <OptionRow
              icon={<Cpu weight="bold" className="size-3.5" />}
              label={STUDIO_COPY.preview.output.model}
              value={render.modelName}
            />
            <OptionRow
              icon={<PricingIcon weight="bold" className="size-3.5 text-current" />}
              label={settings.mode === "audio" ? STUDIO_COPY.controls.format : STUDIO_COPY.controls.resolution}
              value={settings.resolution}
            />
            {settings.durationSeconds !== null ? (
              <OptionRow
                icon={<Clock weight="bold" className="size-3.5" />}
                label={STUDIO_COPY.controls.duration}
                value={formatDuration(settings.durationSeconds)}
              />
            ) : null}
            {settings.mode !== "audio" ? (
              <OptionRow
                icon={<Crop weight="bold" className="size-3.5" />}
                label={STUDIO_COPY.controls.aspectRatio}
                value={aspectLabel ? `${settings.aspectRatio} (${aspectLabel})` : settings.aspectRatio}
              />
            ) : null}
            {settings.audio ? (
              <OptionRow
                icon={<SpeakerHigh weight="bold" className="size-3.5" />}
                label={STUDIO_COPY.controls.audio}
                value={STUDIO_COPY.preview.output.nativeAudio}
              />
            ) : null}
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Coins weight="bold" className="size-3.5" />
                {STUDIO_COPY.preview.output.cost}
              </span>
              <span className="font-mono text-foreground/90">{price}</span>
            </div>
          </div>
        </div>

        {references.length > 0 ? (
          <div className="shrink-0">
            <p className="mb-1.5 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              {STUDIO_COPY.preview.output.assets}
            </p>
            <div className="rounded-lg bg-surface-inset p-3">
              <div className="flex gap-2 overflow-x-auto overflow-y-hidden pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {references.map((reference) => (
                  <PreviewReference key={`${reference.input.assetId}-${reference.index}`} reference={reference} />
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {render.status === "failed" ? (
          <div className="shrink-0 rounded-lg bg-surface-inset p-3.5 text-xs leading-relaxed text-muted-foreground">
            {STUDIO_COPY.preview.output.failedBody}
            {render.failureCode ? <span className="ml-1 font-mono text-[0.6875rem]">{render.failureCode}</span> : null}
          </div>
        ) : null}

        <div className="flex min-h-20 flex-1 flex-col">
          <p className="mb-1.5 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            {STUDIO_COPY.preview.output.prompt}
          </p>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-surface-inset p-3.5">
            <div className="min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-foreground/85">
                {render.prompt
                  ? splitPromptReferences(render.prompt, referenceByLabel).map(({ part, reference }, index) =>
                      reference ? (
                        <span
                          key={index}
                          className={REFERENCE_MENTION_CLASS}
                          onMouseEnter={(event) =>
                            setHovered({ reference, rect: event.currentTarget.getBoundingClientRect() })
                          }
                          onMouseLeave={() => setHovered(null)}
                        >
                          {part}
                        </span>
                      ) : (
                        <span key={index}>{part}</span>
                      ),
                    )
                  : STUDIO_COPY.preview.output.noPrompt}
              </p>
            </div>
          </div>
        </div>
      </div>
      <StudioReferencePreview hovered={hovered} layerClassName="z-20" />
    </div>
  );
}
