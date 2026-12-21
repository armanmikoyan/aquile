"use client";

import { useEffect, useRef, useState } from "react";
import { useAtom } from "jotai";
import {
  ClockCounterClockwiseIcon as ClockCounterClockwise,
  QuestionMarkIcon as QuestionMark,
  WarningIcon as TriangleAlert,
} from "@phosphor-icons/react/ssr";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { cn } from "cn";
import { STUDIO_COPY } from "./constants";
import { previewTabAtom } from "./state";
import { StudioGenerating } from "./studio-generating";
import { StudioOutputStatus } from "./studio-output-status";
import { StudioPreviewEmpty } from "./studio-preview-empty";
import { StudioPreviewInfo } from "./studio-preview-info";
import { StudioPreviewStage } from "./studio-preview-stage";
import { StudioTakes } from "./studio-takes";
import type { StudioPreviewProps, StudioPreviewTab } from "./types";

const TAB_LABELS: Record<StudioPreviewTab, string> = {
  guide: STUDIO_COPY.preview.tabs.guide,
  generations: STUDIO_COPY.preview.tabs.generations,
};

const TAB_SETTLE_MS = 300;

function GenerationsSkeleton() {
  return (
    <div aria-hidden data-preview-skeleton>
      <div className="flex min-w-0 flex-col gap-4 xl:relative xl:block xl:pr-[19rem]">
        <div className="skeleton-pulse aspect-[4/3] w-full rounded-lg bg-surface-raised xl:aspect-auto xl:h-[34rem]" />
        <div className="skeleton-pulse h-40 w-full rounded-lg bg-surface-raised xl:absolute xl:inset-y-0 xl:right-0 xl:h-[34rem] xl:w-72" />
      </div>
      <div className="mt-7">
        <div className="skeleton-pulse h-3 w-24 rounded bg-surface-raised" />
        <div className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="skeleton-pulse aspect-3/4 rounded-lg bg-surface-raised" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function StudioPreview({ studio, children }: StudioPreviewProps) {
  const { activeRender, renders, submission } = studio;
  const [previewTab, setPreviewTab] = useAtom(previewTabAtom);
  const visibleTab = previewTab === "generations" ? "generations" : "guide";
  const [generationsSkeleton, setGenerationsSkeleton] = useState(false);
  const skeletonTimer = useRef<number | null>(null);
  const failed = submission.status === "error" || submission.status === "funds" || submission.status === "signin";
  const loading =
    activeRender?.status === "submitting" || activeRender?.status === "queued" || activeRender?.status === "running";
  const renderFailed = activeRender?.status === "failed";
  const outputItem = activeRender?.output;
  const hasGenerations = renders.length > 0 || Boolean(studio.historyPage.cursor);

  useEffect(
    () => () => {
      if (skeletonTimer.current !== null) window.clearTimeout(skeletonTimer.current);
    },
    [],
  );

  const handlePreviewTabChange = (next: StudioPreviewTab) => {
    setPreviewTab(next);
    if (skeletonTimer.current !== null) window.clearTimeout(skeletonTimer.current);
    if (next === "generations") {
      setGenerationsSkeleton(true);
      skeletonTimer.current = window.setTimeout(() => {
        skeletonTimer.current = null;
        setGenerationsSkeleton(false);
      }, TAB_SETTLE_MS);
    } else {
      setGenerationsSkeleton(false);
    }
  };

  return (
    <section className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto pb-4 sm:pb-6">
        <div className="px-3 pt-2 sm:px-4">
          <SegmentedTabs
            value={visibleTab}
            onValueChange={handlePreviewTabChange}
            ariaLabel={STUDIO_COPY.preview.title}
            appearance="studio"
            options={(["guide", "generations"] as StudioPreviewTab[]).map((id) => ({
              value: id,
              label: TAB_LABELS[id],
              icon: id === "guide" ? QuestionMark : ClockCounterClockwise,
            }))}
          />
        </div>

        <div className="px-3 pt-2 sm:px-4 sm:pt-3">
          {visibleTab === "guide" ? (
            <>
              <StudioPreviewEmpty mode={studio.mode} task={studio.task} taskLabel={studio.taskLabel} />
              {failed ? <StudioOutputStatus studio={studio} /> : null}
            </>
          ) : generationsSkeleton ? (
            <GenerationsSkeleton />
          ) : (
            <>
              <div className={cn("flex min-w-0 flex-col gap-4", activeRender && "xl:relative xl:block xl:pr-[19rem]")}>
                <div className={cn("min-w-0", activeRender && "xl:h-[34rem]")}>
                  {loading ? (
                    <StudioGenerating studio={studio} />
                  ) : outputItem ? (
                    <StudioPreviewStage studio={studio} />
                  ) : renderFailed ? (
                    <div className="relative mx-auto flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg bg-surface px-6 text-center xl:aspect-auto xl:h-full">
                      <div>
                        <span className="mx-auto grid size-10 place-items-center rounded-full bg-surface-hover text-muted-foreground">
                          <TriangleAlert weight="bold" className="size-4" />
                        </span>
                        <p className="mt-3 text-sm font-medium">{STUDIO_COPY.preview.output.failedTitle}</p>
                        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                          {STUDIO_COPY.preview.output.failedBody}
                        </p>
                      </div>
                    </div>
                  ) : !hasGenerations ? (
                    <div className="rounded-lg bg-surface px-5 py-12 text-center">
                      <p className="text-xs font-medium">{STUDIO_COPY.preview.output.emptyTitle}</p>
                      <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                        {STUDIO_COPY.preview.output.emptyBody}
                      </p>
                    </div>
                  ) : null}
                </div>

                {activeRender ? (
                  <div className="w-full min-w-0 shrink-0 xl:absolute xl:inset-y-0 xl:right-0 xl:w-72">
                    <div className="h-full">
                      <StudioPreviewInfo studio={studio} />
                    </div>
                  </div>
                ) : null}
              </div>

              {failed ? <StudioOutputStatus studio={studio} /> : null}
              <StudioTakes studio={studio} />
            </>
          )}

          {children}
        </div>
      </div>
    </section>
  );
}
