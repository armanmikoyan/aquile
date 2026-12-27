"use client";

import { type ReactNode } from "react";
import {
  ClockIcon as Clock,
  CropIcon as Crop,
  UploadSimpleIcon as UploadSimple,
  SpeakerHighIcon as SpeakerHigh,
} from "@phosphor-icons/react/ssr";
import { PricingIcon } from "@/components/sidebar/pricing-icon";
import type { ModelInputKind, ModelOption } from "@/lib/catalog/types";
import { formatDurationRange, formatRate } from "@/components/studio/utils";
import { MODEL_PICKER_COPY } from "./constants";
import { ModelMark } from "./model-mark";
import { ModelBadge } from "./model-badge";

const DETAILS_PANE = "hidden w-[22rem] shrink-0 flex-col overflow-hidden border-l border-border xl:flex";

export function ModelDetails({ model }: { model: ModelOption }) {
  const caps = model.capabilities;
  const resolutions = caps.resolutions.filter((resolution) => resolution !== "Original");
  const aspectRatios = caps.aspectRatios.filter((ratio) => ratio !== "Original");

  return (
    <aside aria-label={MODEL_PICKER_COPY.detailsLabel} className={DETAILS_PANE}>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="flex min-w-0 items-center gap-3">
          <ModelMark vendor={model.vendor} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="flex min-w-0 items-center gap-1.5">
              <span className="min-w-0 wrap-anywhere text-xs font-semibold text-foreground">{model.displayName}</span>
              {model.badge ? <ModelBadge label={model.badge} /> : null}
            </p>
            <p className="wrap-anywhere text-2xs uppercase tracking-[0.14em] text-muted-foreground/80">
              {model.vendor?.name ?? MODEL_PICKER_COPY.other}
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          {model.priceVaries ? "From " : null}
          <span className="text-xs font-medium tabular-nums text-foreground">{formatRate(model)}</span>
        </p>

        <p className="mt-4 text-xs leading-relaxed break-words text-muted-foreground">{model.summary}</p>

        <p className="mt-5 text-2xs font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
          {MODEL_PICKER_COPY.capabilities}
        </p>
        <dl className="mt-3 space-y-3.5">
          {caps.durationsSeconds.length > 0 ? (
            <Spec
              icon={<Clock weight="bold" className="size-3.5" />}
              label={MODEL_PICKER_COPY.duration}
              value={formatDurationRange(caps.durationsSeconds)}
            />
          ) : null}
          <Spec
            icon={<SpeakerHigh weight="bold" className="size-3.5" />}
            label={MODEL_PICKER_COPY.audio}
            value={caps.audio ? MODEL_PICKER_COPY.nativeAudio : MODEL_PICKER_COPY.silent}
          />
          {resolutions.length > 0 ? (
            <Spec
              icon={<PricingIcon weight="bold" className="size-3.5 text-current" />}
              label={MODEL_PICKER_COPY.resolutions}
              value={resolutions.join(" · ")}
            />
          ) : null}
          {aspectRatios.length > 0 ? (
            <Spec
              icon={<Crop weight="bold" className="size-3.5" />}
              label={MODEL_PICKER_COPY.aspectRatios}
              value={aspectRatios.join(" · ")}
            />
          ) : null}
          <Spec
            icon={<UploadSimple weight="bold" className="size-3.5" />}
            label={MODEL_PICKER_COPY.inputs}
            value={caps.inputs.map((input) => inputLabel(input)).join(" · ") || "—"}
          />
        </dl>
      </div>
    </aside>
  );
}

function Spec({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="grid gap-1">
      <dt className="flex items-center gap-1.5 text-2xs font-medium uppercase tracking-[0.14em] leading-none text-muted-foreground/70">
        {icon ? <span className="grid size-3.5 shrink-0 place-items-center">{icon}</span> : null}
        {label}
      </dt>
      <dd className="text-xs font-medium leading-snug text-foreground">{value}</dd>
    </div>
  );
}

function inputLabel(input: ModelInputKind) {
  return MODEL_PICKER_COPY.inputLabels[input];
}
