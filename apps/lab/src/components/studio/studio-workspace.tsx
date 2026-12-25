"use client";

import { useAtom } from "jotai";
import { useEffect, useRef } from "react";
import { ClockCounterClockwiseIcon, CaretDownIcon, CheckIcon, QuestionMarkIcon } from "@phosphor-icons/react/ssr";
import { useMobile } from "@/hooks/use-mobile";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { Button } from "@/ui/button";
import { Link } from "@/components/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/ui/dropdown-menu";
import { GENERATION_MODES, STUDIO_COPY, STUDIO_LABELS } from "./constants";
import { useStudio } from "./hooks/use-studio";
import { previewTabAtom } from "./state";
import { StudioControls } from "./studio-controls";
import { StudioPreview } from "./studio-preview";
import type { StudioWorkspaceProps } from "./types";

export function StudioWorkspace(props: StudioWorkspaceProps) {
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
          listClassName="max-lg:w-full max-lg:[&>button]:flex-auto max-lg:[&>button]:px-1 max-sm:[&>button]:text-xs max-lg:[&_svg]:hidden"
          options={[
            { value: "guide", label: STUDIO_COPY.preview.tabs.guide, icon: QuestionMarkIcon },
            { value: "generations", label: STUDIO_COPY.preview.tabs.generations, icon: ClockCounterClockwiseIcon },
          ]}
        />
        {compact && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                className="h-11 px-2 max-sm:gap-1 max-sm:px-1.5 capitalize"
                aria-label={`Switch studio: ${studio.mode}`}
              >
                {studio.mode}
                <CaretDownIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent aria-label="Switch studio">
              {GENERATION_MODES.map((mode) => (
                <DropdownMenuItem key={mode} asChild>
                  <Link
                    href={`/create/${mode}`}
                    className="flex min-h-11 items-center justify-between"
                    aria-current={mode === studio.mode ? "page" : undefined}
                  >
                    {STUDIO_LABELS[mode]}
                    {mode === studio.mode && <CheckIcon className="text-brand" />}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <StudioPreview studio={studio} />
      {(!compact || tab === "guide") && <StudioControls studio={studio} compact={compact} />}
    </div>
  );
}
