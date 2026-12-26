"use client";

import { useAtomValue } from "jotai";
import { CaretDownIcon, ClockIcon, CpuIcon, CropIcon, SlidersHorizontalIcon } from "@phosphor-icons/react/ssr";
import { PricingIcon } from "@/components/sidebar/pricing-icon";
import type { GenerationMode } from "@/lib/catalog/types";
import { cn } from "cn";
import { Skeleton } from "@/ui/skeleton";
import { Button } from "@/ui/button";
import { StudioFrame } from "./studio-frame";
import { StudioField } from "./studio-field";
import { GenerationsSkeleton } from "./generations-skeleton";
import { STUDIO_COPY, STUDIO_LABELS } from "./constants";
import { previewTabAtom } from "./state";

const { controls } = STUDIO_COPY;

function PendingSelect({ label, icon }: Pick<React.ComponentProps<typeof StudioField>, "label" | "icon">) {
  return (
    <StudioField label={label} icon={icon}>
      <div className="mt-2 flex h-control items-center justify-between rounded-lg bg-surface-inset px-2.5">
        <Skeleton className="h-3 w-1/2 rounded" />
        <CaretDownIcon className="size-3.5 text-muted-foreground" />
      </div>
    </StudioField>
  );
}

function GuideSkeleton() {
  return (
    <div
      aria-hidden
      className="flex flex-col items-center rounded-lg bg-surface px-3 py-4 sm:px-6 sm:py-6 lg:min-h-full lg:justify-center"
    >
      <Skeleton className="h-5 w-36 rounded" />
      <Skeleton className="mt-2 h-3 w-3/4 max-w-md rounded" />
      <div className="mt-4 grid w-full max-w-3xl gap-2 sm:mt-6 sm:grid-cols-3 sm:gap-3">
        {[1, 2, 3].map((step) => (
          <div key={step} className="flex items-center overflow-hidden rounded-lg bg-surface-inset sm:block">
            <Skeleton className="aspect-[4/3] w-1/3 sm:w-full" />
            <div className="flex-1 space-y-2 p-2.5">
              <span className="grid size-4.5 place-items-center rounded-md bg-surface-hover text-2xs text-muted-foreground">
                {step}
              </span>
              <Skeleton className="h-3 w-2/3 rounded" />
              <Skeleton className="h-2.5 w-full rounded" />
              <Skeleton className="h-2.5 w-4/5 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StudioSkeleton({ mode }: { mode: GenerationMode }) {
  const tab = useAtomValue(previewTabAtom);
  return (
    <StudioFrame
      mode={mode}
      switcher={
        <div className="flex h-control items-center gap-2 rounded-lg bg-surface-inset px-2.5 text-2xs text-muted-foreground lg:hidden">
          <Skeleton className="size-4 rounded" />
          {STUDIO_LABELS[mode]} / <Skeleton className="h-3 w-24 rounded" />
          <CaretDownIcon className="ml-auto size-4" />
        </div>
      }
    >
      <section
        aria-busy="true"
        className="min-h-0 flex-1 overflow-hidden px-2 pt-2 pb-4 sm:px-4 sm:pt-3 lg:col-start-2 lg:row-start-2"
      >
        {tab === "guide" ? <GuideSkeleton /> : <GenerationsSkeleton mode={mode} />}
      </section>
      <aside
        aria-busy="true"
        className={cn(
          "flex w-full shrink-0 flex-col lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-2 lg:mb-4 lg:ml-4 lg:min-h-0 lg:w-96 xl:w-104",
          tab === "generations" && "max-lg:hidden",
        )}
      >
        <div className="mb-2 hidden h-control items-center gap-2 rounded-lg bg-surface-inset px-3 lg:flex">
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-3 w-32 rounded" />
          <CaretDownIcon className="ml-auto size-4 text-muted-foreground" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col bg-surface lg:rounded-lg">
          <div className="flex-1 space-y-4 overflow-hidden px-3 pt-3 sm:p-4 lg:space-y-4 [&>div]:mt-0">
            <div className="hidden lg:block [&>div]:mt-0">
              <PendingSelect label={controls.model} icon={<CpuIcon className="size-3.5" />} />
            </div>
            <div>
              <p className="mb-2 hidden text-label font-medium text-muted-foreground lg:block">{controls.prompt}</p>
              <div className="space-y-2 rounded-lg bg-surface-inset p-3 min-h-24 sm:min-h-28 lg:min-h-[clamp(8rem,22dvh,16rem)]">
                <Skeleton className="h-3 w-4/5 rounded" />
                <Skeleton className="h-3 w-1/2 rounded" />
              </div>
            </div>
            <div className={cn("hidden gap-2 lg:grid [&>div]:mt-0", mode === "video" ? "grid-cols-3" : "grid-cols-2")}>
              {mode !== "audio" && (
                <PendingSelect label={controls.aspectRatio} icon={<CropIcon className="size-3.5" />} />
              )}
              <PendingSelect
                label={mode === "audio" ? controls.format : controls.resolution}
                icon={<PricingIcon className="size-3.5" />}
              />
              {mode !== "image" && (
                <PendingSelect label={controls.duration} icon={<ClockIcon className="size-3.5" />} />
              )}
            </div>
          </div>
          <div className="flex gap-2 px-3 pt-2 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:px-4 lg:p-4">
            <Button disabled size="cta" className="flex-1">
              {controls.generate[mode]}
              <Skeleton className="h-3 w-9 rounded" />
            </Button>
            <Button disabled size="icon-lg" className="lg:hidden" variant="secondary" aria-label="Studio settings">
              <SlidersHorizontalIcon className="size-5" />
            </Button>
          </div>
        </div>
      </aside>
    </StudioFrame>
  );
}
