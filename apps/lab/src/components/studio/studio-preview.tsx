"use client";

import { useAtom } from "jotai";
import { PencilSimpleIcon, WarningIcon as TriangleAlert } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { Button } from "@/ui/button";
import { EmptyState, MediaIllustration } from "@/ui/empty-state";
import { STUDIO_COPY } from "./constants";
import { previewTabAtom } from "./state";
import { GenerationsSkeleton } from "./generations-skeleton";
import { StudioGenerating } from "./studio-generating";
import { StudioOutputStatus } from "./studio-output-status";
import { StudioPreviewEmpty } from "./studio-preview-empty";
import { StudioPreviewInfo } from "./studio-preview-info";
import { StudioPreviewStage } from "./studio-preview-stage";
import { StudioTakes } from "./studio-takes";
import type { StudioPreviewProps } from "./types";

export function StudioPreview({ studio, children }: StudioPreviewProps) {
  const { activeRender, renders, submission } = studio;
  const [visibleTab, setTab] = useAtom(previewTabAtom);
  const failed = submission.status === "error" || submission.status === "funds" || submission.status === "signin";
  const loading =
    activeRender?.status === "submitting" || activeRender?.status === "queued" || activeRender?.status === "running";
  const renderFailed = activeRender?.status === "failed";
  const outputItem = activeRender?.output;
  const hasGenerations = renders.length > 0 || Boolean(studio.historyPage.cursor);
  const empty = visibleTab === "generations" && !studio.historyPending && !hasGenerations && !activeRender;

  return (
    <section className="relative flex min-w-0 flex-auto flex-col lg:min-h-0 lg:flex-1 lg:col-start-2 lg:row-start-2">
      <div className="flex flex-1 flex-col pb-4 lg:min-h-0 lg:overflow-x-hidden lg:overflow-y-auto">
        <div className={cn("flex-1 px-2 pt-2 sm:px-4 sm:pt-3", empty && "flex flex-col")}>
          {visibleTab === "guide" ? (
            <>
              <StudioPreviewEmpty
                mode={studio.mode}
                task={studio.task}
                taskLabel={studio.taskLabel}
                settings={[studio.selectedModel?.displayName, studio.aspect, studio.resolution]}
              />
              {failed ? <StudioOutputStatus studio={studio} /> : null}
            </>
          ) : studio.historyPending && !hasGenerations ? (
            <GenerationsSkeleton mode={studio.mode} />
          ) : empty ? (
            <>
              <EmptyState
                className="flex-1"
                illustration={<MediaIllustration />}
                title={STUDIO_COPY.preview.output.emptyTitle}
                description={STUDIO_COPY.preview.output.emptyBody}
                action={
                  <Button
                    type="button"
                    size="cta"
                    className="lg:h-11"
                    onClick={() => {
                      setTab("guide");
                      requestAnimationFrame(() => document.getElementById("studio-prompt")?.focus());
                    }}
                  >
                    <PencilSimpleIcon weight="bold" />
                    {STUDIO_COPY.preview.output.emptyAction}
                  </Button>
                }
              />
              {failed ? <StudioOutputStatus studio={studio} /> : null}
            </>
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
