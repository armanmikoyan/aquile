"use client";

import { useAtom } from "jotai";
import { usePathname } from "next/navigation";
import {
  CaretDownIcon as ChevronDown,
  ClockIcon as Clock,
  ClockCounterClockwiseIcon as ClockCounterClockwise,
  CpuIcon as Cpu,
  CropIcon as Crop,
  ImagesIcon as Images,
  PlusIcon as Plus,
  QuestionMarkIcon as QuestionMark,
} from "@phosphor-icons/react/ssr";
import { NAV_FEATURE_ICONS } from "@/components/nav/constants";
import { PricingIcon } from "@/components/sidebar/pricing-icon";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { Button } from "@/ui/button";
import { StudioFieldBadge } from "./studio-field-badge";
import { cn } from "cn";
import {
  DEFAULT_TASK,
  SKELETON_BAR,
  SKELETON_DETAIL,
  SKELETON_SURFACE,
  STUDIO_COPY,
  STUDIO_LABELS,
  STUDIO_TASKS,
  TASK_FIELDS,
  TASK_ICON_KEYS,
} from "./constants";
import { StudioPreviewEmpty } from "./studio-preview-empty";
import { previewTabAtom } from "./state";
import type { GenerationMode } from "./types";

function modeFromPath(pathname: string): GenerationMode {
  const segment = pathname.split("/")[2];

  return segment === "video" || segment === "audio" ? segment : "image";
}

/** A select row that keeps the real label, height and chevron; only the value loads. */
function SelectSkeleton({ label, width, icon }: { label: string; width: string; icon?: React.ReactNode }) {
  return (
    <div className="mt-5">
      <p className="flex items-center gap-1.5 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {icon}
        {label}
      </p>
      <div className={cn(SKELETON_SURFACE, "mt-2 flex h-9 items-center justify-between px-3 skeleton-pulse")}>
        <span className={cn(SKELETON_DETAIL, width)} />
        <ChevronDown weight="bold" className="size-3.5 text-muted-foreground/80" />
      </div>
    </div>
  );
}

/**
 * Static chrome — header tabs, field labels, the queue button and section
 * headings — renders live, so the shell does not flash a different shape than
 * the studio that replaces it. Only values that come from the engine pulse.
 */
export function StudioSkeleton() {
  const mode = modeFromPath(usePathname());
  const [previewTab, setPreviewTab] = useAtom(previewTabAtom);
  const isAudio = mode === "audio";
  const taskTabs = STUDIO_TASKS[mode];
  const activeTask = DEFAULT_TASK[mode];
  const taskLabel = taskTabs.find((tab) => tab.task === activeTask)?.label;
  const fields = activeTask
    ? TASK_FIELDS[activeTask]
    : {
        prompt: true,
        inputs: false,
        aspect: false,
        duration: true,
        resolution: true,
        audio: false,
        consent: false,
      };
  const hasReferences = fields.inputs;

  return (
    <div className="flex min-h-[calc(100vh-3rem)] flex-col lg:h-[calc(100vh-3rem)] lg:min-h-180 lg:overflow-hidden">
      <div className="flex min-h-14 shrink-0 items-center gap-3 bg-background px-3 py-2 sm:px-4">
        <span className="hidden shrink-0 whitespace-nowrap text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground sm:inline">
          {STUDIO_LABELS[mode]}
        </span>
        {taskTabs.length > 0 ? (
          <div
            role="group"
            aria-label={STUDIO_LABELS[mode]}
            className="flex min-w-0 items-center gap-1 overflow-x-auto rounded-xl bg-surface-inset p-1"
          >
            {taskTabs.map((tab) => {
              const selected = activeTask === tab.task;
              const Icon = NAV_FEATURE_ICONS[TASK_ICON_KEYS[tab.task]];

              return (
                <span
                  key={tab.task}
                  className={cn(
                    "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-[color,background-color] sm:px-3.5 sm:text-[0.8125rem]",
                    selected ? "bg-brand/10 text-brand backdrop-blur-lg" : "text-muted-foreground",
                  )}
                >
                  {Icon ? (
                    <Icon
                      weight="bold"
                      aria-hidden
                      className={cn("size-3.5 shrink-0", selected ? "text-brand" : "text-current opacity-70")}
                    />
                  ) : null}
                  {tab.label}
                </span>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="flex w-full shrink-0 flex-col bg-surface lg:my-3 lg:ml-3 lg:w-90 lg:overflow-hidden lg:rounded-lg">
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {hasReferences ? (
              <div className="mt-5">
                <p className="flex items-center gap-1.5 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  <Images weight="bold" className="size-3.5" />
                  {STUDIO_COPY.controls.library}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="flex size-17.5 flex-col items-center justify-center gap-1.5 rounded-lg bg-surface-inset text-muted-foreground">
                    <Plus weight="bold" className="size-3.5" />
                    <span className="text-xs">{STUDIO_COPY.controls.add}</span>
                  </span>
                </div>
              </div>
            ) : null}

            <SelectSkeleton
              label={STUDIO_COPY.controls.model}
              width="w-28"
              icon={<Cpu weight="bold" className="size-3.5" />}
            />

            {fields.aspect || fields.resolution ? (
              <div className={cn("mt-5 grid gap-3 [&>div]:mt-0", fields.aspect && fields.resolution && "grid-cols-2")}>
                {fields.aspect ? (
                  <SelectSkeleton
                    label={STUDIO_COPY.controls.aspectRatio}
                    width="w-14"
                    icon={<Crop weight="bold" className="size-3.5" />}
                  />
                ) : null}
                {fields.resolution ? (
                  <SelectSkeleton
                    label={isAudio ? STUDIO_COPY.controls.format : STUDIO_COPY.controls.resolution}
                    width="w-10"
                    icon={<PricingIcon weight="bold" className="size-3.5 text-current" />}
                  />
                ) : null}
              </div>
            ) : null}
            {fields.duration ? (
              <SelectSkeleton
                label={STUDIO_COPY.controls.duration}
                width="w-12"
                icon={<Clock weight="bold" className="size-3.5" />}
              />
            ) : null}
            {fields.prompt ? (
              <div className="mt-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    {STUDIO_COPY.controls.prompt}
                  </span>
                  <StudioFieldBadge required />
                </div>
                <div className="mt-2 overflow-hidden rounded-lg bg-surface-inset">
                  <div className="relative">
                    <div
                      className={cn(
                        "min-h-36 whitespace-pre-line px-3 pt-2.5 text-xs leading-relaxed text-muted-foreground/80",
                        hasReferences ? "pb-10" : "pb-2.5",
                      )}
                    >
                      {hasReferences
                        ? `${STUDIO_COPY.controls.placeholders[mode]}\n${STUDIO_COPY.controls.referenceOrder}`
                        : STUDIO_COPY.controls.placeholders[mode]}
                    </div>
                    {hasReferences ? (
                      <span className="absolute bottom-2 left-3 inline-flex h-7 items-center rounded-full bg-foreground/10 px-2.5 font-mono text-[0.6875rem] text-muted-foreground">
                        {STUDIO_COPY.controls.referenceAssets}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="bg-surface p-4">
            <Button type="button" size="cta" tabIndex={-1} aria-hidden className="w-full whitespace-nowrap">
              {STUDIO_COPY.controls.generate[mode]}
              <span aria-hidden className="opacity-60">
                ·
              </span>
              <span className="inline-flex w-9 shrink-0 justify-center">
                <span className={cn(SKELETON_BAR, "h-3 w-8 skeleton-pulse")} />
              </span>
            </Button>
          </div>
        </div>

        <section className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto pb-4 sm:pb-6">
            <div className="px-3 pt-2 sm:px-4">
              <SegmentedTabs
                value={previewTab}
                onValueChange={setPreviewTab}
                ariaLabel={STUDIO_COPY.preview.title}
                appearance="studio"
                options={[
                  { value: "guide" as const, label: STUDIO_COPY.preview.tabs.guide, icon: QuestionMark },
                  {
                    value: "generations" as const,
                    label: STUDIO_COPY.preview.tabs.generations,
                    icon: ClockCounterClockwise,
                  },
                ]}
              />
            </div>

            <div className="px-4 pt-2 sm:px-6 sm:pt-3">
              {previewTab === "guide" ? (
                <StudioPreviewEmpty mode={mode} task={activeTask} taskLabel={taskLabel} />
              ) : (
                <>
                  <div className="flex min-w-0 flex-col gap-4 xl:relative xl:block xl:pr-[19rem]">
                    <div className="min-w-0 xl:h-[34rem]">
                      <div className="skeleton-pulse relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-lg bg-surface-raised xl:aspect-auto xl:h-full" />
                    </div>
                    <div className="w-full min-w-0 shrink-0 xl:absolute xl:inset-y-0 xl:right-0 xl:w-72">
                      <div className="skeleton-pulse h-full rounded-lg bg-surface-raised xl:h-[34rem]" />
                    </div>
                  </div>
                  <div className="mt-7">
                    <div className="flex items-center justify-between">
                      <span className="text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                        {STUDIO_COPY.takes.title}
                      </span>
                      <span className="skeleton-pulse h-3 w-14 rounded bg-surface-raised" />
                    </div>
                    <div className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
                      {Array.from({ length: 6 }, (_, index) => (
                        <div key={index} className="skeleton-pulse aspect-3/4 rounded-lg bg-surface-raised" />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
