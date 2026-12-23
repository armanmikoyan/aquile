"use client";

import { useAtom } from "jotai";
import { useEffect, useRef } from "react";
import { ClockCounterClockwiseIcon, PencilSimpleIcon, QuestionMarkIcon } from "@phosphor-icons/react/ssr";
import { useMobile } from "@/hooks/use-mobile";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { STUDIO_COPY, STUDIO_LABELS } from "./constants";
import { useStudio } from "./hooks/use-studio";
import { previewTabAtom } from "./state";
import { StudioControls } from "./studio-controls";
import { StudioPreview } from "./studio-preview";
import type { StudioWorkspaceProps } from "./types";

// Let CSS select the label and icon before the first client render.
function CreationTabLabel() {
  return (
    <>
      <span className="flex items-center gap-1.5 lg:hidden">
        <PencilSimpleIcon aria-hidden weight="bold" className="size-4.5" />
        {STUDIO_COPY.preview.tabs.create}
      </span>
      <span className="hidden items-center gap-1.5 lg:flex">
        <QuestionMarkIcon aria-hidden weight="bold" className="size-3.5" />
        {STUDIO_COPY.preview.tabs.guide}
      </span>
    </>
  );
}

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
      className="flex min-h-[calc(100dvh-3rem)] scroll-mt-12 flex-col lg:grid lg:h-[calc(100dvh-3rem)] lg:min-h-112 lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden"
    >
      <h1 className="sr-only">{STUDIO_LABELS[studio.mode]}</h1>
      <div className="sticky top-12 z-20 bg-background px-2 sm:px-4 pt-2 pb-1 lg:static lg:col-start-2 lg:row-start-1 lg:pb-0">
        <SegmentedTabs
          value={tab}
          onValueChange={setTab}
          ariaLabel={STUDIO_COPY.preview.title}
          appearance="studio"
          listClassName="max-sm:w-full max-sm:[&>button]:flex-1 max-sm:[&>button]:px-2"
          options={[
            { value: "guide", label: <CreationTabLabel /> },
            { value: "generations", label: STUDIO_COPY.preview.tabs.generations, icon: ClockCounterClockwiseIcon },
          ]}
        />
      </div>
      {(!compact || tab === "guide") && <StudioControls studio={studio} />}
      <StudioPreview studio={studio} />
    </div>
  );
}
