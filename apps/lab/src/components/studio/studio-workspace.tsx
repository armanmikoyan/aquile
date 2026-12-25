"use client";

import { useAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { ClockCounterClockwiseIcon, CaretDownIcon, CheckIcon, QuestionMarkIcon } from "@phosphor-icons/react/ssr";
import { useMobile } from "@/hooks/use-mobile";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { Button } from "@/ui/button";
import { Link } from "@/components/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/ui/dropdown-menu";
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
  const [expanded, setExpanded] = useState<typeof studio.mode | null>(null);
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
        {compact && (
          <DropdownMenu onOpenChange={() => setExpanded(null)}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                className="h-auto min-h-11 w-full justify-start gap-2 px-3 py-2 text-label!"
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
            </DropdownMenuTrigger>
            <DropdownMenuContent aria-label="Switch studio" className="py-2">
              {(["image", "video", "audio"] as const).map((mode) => {
                const tasks = availableTaskTabs(mode, modelsForMode(props.catalog, mode));
                const open = expanded === mode;
                return (
                  <div key={mode}>
                    <DropdownMenuItem
                      aria-expanded={open}
                      disabled={!tasks.length}
                      onSelect={(event) => {
                        event.preventDefault();
                        setExpanded(open ? null : mode);
                      }}
                      className="flex min-h-12 items-center gap-2 px-3 font-medium"
                    >
                      {STUDIO_LABELS[mode]}
                      {mode === studio.mode && <CheckIcon aria-hidden className="text-brand" />}
                      <CaretDownIcon aria-hidden className={open ? "ml-auto rotate-180" : "ml-auto"} />
                    </DropdownMenuItem>
                    {open && (
                      <div className="mb-2 space-y-1">
                        {tasks.map(({ task, label }) => {
                          const active = mode === studio.mode && task === studio.task;
                          const content = (
                            <>
                              <StudioTaskIcon task={task} className="size-4 shrink-0" />
                              {label}
                            </>
                          );
                          const style =
                            "flex items-center gap-2 rounded-lg bg-surface-inset px-2 py-2 text-label aria-current:bg-brand/10 aria-current:text-brand";
                          return mode === studio.mode ? (
                            <DropdownMenuItem
                              key={task}
                              className={style}
                              aria-current={active ? "true" : undefined}
                              onSelect={() => {
                                if (!active) studio.setTask(task);
                                setTab("guide");
                              }}
                            >
                              {content}
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem key={task} asChild>
                              <Link
                                className={style}
                                href={`/create/${mode}?task=${task}`}
                                onClick={() => setTab("guide")}
                              >
                                {content}
                              </Link>
                            </DropdownMenuItem>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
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
