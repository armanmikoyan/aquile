"use client";

import { useAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { ClockCounterClockwiseIcon, CaretDownIcon, CheckIcon, QuestionMarkIcon } from "@phosphor-icons/react/ssr";
import { useMobile } from "@/hooks/use-mobile";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { Button } from "@/ui/button";
import { Link } from "@/components/link";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { modelsForMode } from "@/lib/catalog/options";
import { availableTaskTabs } from "./utils";
import { StudioTaskIcon } from "./studio-header";
import { STUDIO_COPY, STUDIO_LABELS } from "./constants";
import { useStudio } from "./hooks/use-studio";
import { previewTabAtom } from "./state";
import { StudioControls } from "./studio-controls";
import { StudioPreview } from "./studio-preview";
import type { StudioWorkspaceProps } from "./types";

export function StudioWorkspace(props: StudioWorkspaceProps & { catalog: StudioWorkspaceProps["models"] }) {
  const studio = useStudio(props);
  const compact = useMobile();
  const [tab, setTab] = useAtom(previewTabAtom);
  const [switching, setSwitching] = useState(false);
  if (!compact && switching) setSwitching(false);
  const workspace = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (compact && workspace.current && workspace.current.getBoundingClientRect().top < 0) {
      workspace.current.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [compact, tab]);

  return (
    <div
      ref={workspace}
      data-studio-workspace
      className="flex h-[calc(100dvh-3rem)] min-h-112 scroll-mt-12 flex-col lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden"
    >
      <h1 className="sr-only">{STUDIO_LABELS[studio.mode]}</h1>
      <div className="flex max-lg:flex-col lg:items-center gap-1.5 sticky top-12 z-20 bg-background px-2 sm:px-4 pt-2 pb-1 lg:static lg:col-start-2 lg:row-start-1 lg:pb-0">
        <Popover open={switching} onOpenChange={setSwitching}>
          <PopoverTrigger asChild>
            <Button
              variant="secondary"
              className="lg:hidden h-auto min-h-11 w-full justify-start gap-2 px-3 py-2 text-label!"
              aria-label={`Switch studio: ${STUDIO_LABELS[studio.mode]}, ${studio.taskLabel ?? ""}`}
            >
              {studio.task && <StudioTaskIcon task={studio.task} className="size-4 text-brand" />}
              <span className="text-muted-foreground">{STUDIO_LABELS[studio.mode]}</span>
              {studio.taskLabel && (
                <>
                  <span aria-hidden className="text-muted-foreground">
                    /
                  </span>
                  <span className="whitespace-normal text-left">{studio.taskLabel}</span>
                </>
              )}
              <CaretDownIcon className="ml-auto text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Switch studio" className="px-3">
            {(["image", "video", "audio"] as const).map((mode) => {
              const tasks = availableTaskTabs(mode, modelsForMode(props.catalog, mode));
              return (
                <Popover key={mode}>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" disabled={!tasks.length} className="w-full justify-start gap-2">
                      {STUDIO_LABELS[mode]}
                      {mode === studio.mode && <CheckIcon aria-hidden className="text-brand" />}
                      <CaretDownIcon aria-hidden className="ml-auto" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent aria-label={STUDIO_LABELS[mode]} className="px-3">
                    <h2 className="px-2.5 pb-2 text-label font-medium text-muted-foreground">{STUDIO_LABELS[mode]}</h2>
                    {tasks.map(({ task, label }) => {
                      const active = mode === studio.mode && task === studio.task;
                      const select = () => {
                        setSwitching(false);
                        if (mode === studio.mode && !active) studio.setTask(task);
                        setTab("guide");
                      };
                      const content = (
                        <>
                          <StudioTaskIcon task={task} className="size-4" />
                          {label}
                          {active && <CheckIcon aria-hidden className="ml-auto" />}
                        </>
                      );
                      return (
                        <Button
                          key={task}
                          variant="ghost"
                          className="w-full justify-start gap-2 aria-current:bg-brand/10 aria-current:text-brand"
                          aria-current={active ? "true" : undefined}
                          asChild={mode !== studio.mode}
                          onClick={select}
                        >
                          {mode === studio.mode ? (
                            content
                          ) : (
                            <Link href={`/create/${mode}?task=${task}`}>{content}</Link>
                          )}
                        </Button>
                      );
                    })}
                  </PopoverContent>
                </Popover>
              );
            })}
          </PopoverContent>
        </Popover>
        <SegmentedTabs
          value={tab}
          onValueChange={setTab}
          ariaLabel={STUDIO_COPY.preview.title}
          appearance="studio"
          listClassName="max-lg:w-full max-lg:min-h-9! max-lg:p-0.5 max-lg:rounded-lg max-lg:[&>button]:h-8 max-lg:[&>button]:min-h-8! max-lg:[&>button]:flex-1 max-lg:[&>button]:min-w-0 max-lg:[&>button]:px-1 max-lg:[&>button]:text-2xs! max-lg:[&_svg]:size-3.5 max-lg:[&>button]:gap-1"
          options={[
            {
              value: "guide",
              label: STUDIO_COPY.preview.tabs.guide,
              icon: QuestionMarkIcon,
            },
            {
              value: "generations",
              label: STUDIO_COPY.preview.tabs.generations,
              icon: ClockCounterClockwiseIcon,
            },
          ]}
        />
      </div>
      <StudioPreview studio={studio} />
      {(!compact || tab === "guide") && <StudioControls studio={studio} compact={compact} />}
    </div>
  );
}
