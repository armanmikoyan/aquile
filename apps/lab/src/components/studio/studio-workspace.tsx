"use client";

import { useAtom } from "jotai";
import { useEffect, useRef } from "react";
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
  const workspace = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (compact && workspace.current && workspace.current.getBoundingClientRect().top < 0) {
      workspace.current.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [compact, tab]);

  return (
    <div
      ref={workspace}
      className="flex h-[calc(100dvh-3rem)] min-h-112 scroll-mt-12 flex-col lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden"
    >
      <h1 className="sr-only">{STUDIO_LABELS[studio.mode]}</h1>
      <div className="flex items-center gap-1.5 sticky top-12 z-20 bg-background px-2 sm:px-4 pt-2 pb-1 lg:static lg:col-start-2 lg:row-start-1 lg:pb-0">
        <SegmentedTabs
          className="max-lg:flex-1"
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
              label: compact ? "My gen" : STUDIO_COPY.preview.tabs.generations,
              icon: ClockCounterClockwiseIcon,
            },
          ]}
        />
        {compact && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                className="h-9 min-h-9! max-lg:text-2xs! px-2 max-sm:gap-1 max-sm:px-1.5 capitalize"
                aria-label={`Switch studio: ${studio.mode}`}
              >
                {studio.mode}
                <CaretDownIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent aria-label="Switch studio">
              {(["image", "video", "audio"] as const).map((mode) => {
                const tasks = availableTaskTabs(mode, modelsForMode(props.catalog, mode));
                return (
                  <div key={mode} className="mb-3 last:mb-0">
                    <DropdownMenuItem asChild>
                      <Link
                        href={`/create/${mode}`}
                        onClick={() => setTab("guide")}
                        className="flex items-center justify-between font-medium"
                        aria-current={mode === studio.mode ? "page" : undefined}
                      >
                        {STUDIO_LABELS[mode]}
                        {mode === studio.mode && <CheckIcon className="text-brand" />}
                      </Link>
                    </DropdownMenuItem>
                    <div className="grid grid-cols-2 gap-1.5">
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
                  </div>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <StudioPreview studio={studio} />
      {(!compact || tab === "guide") && <StudioControls studio={studio} compact={compact} />}
    </div>
  );
}
