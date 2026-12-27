"use client";
import type { ReactNode, Ref } from "react";
import { useAtom } from "jotai";
import { ClockCounterClockwiseIcon, QuestionMarkIcon } from "@phosphor-icons/react/ssr";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import type { GenerationMode } from "@/lib/catalog/types";
import { STUDIO_COPY, STUDIO_LABELS } from "./constants";
import { previewTabAtom } from "./state";

export function StudioFrame({
  ref,
  mode,
  switcher,
  children,
  controls,
}: {
  ref?: Ref<HTMLDivElement>;
  mode: GenerationMode;
  switcher: ReactNode;
  children: ReactNode;
  controls: ReactNode;
}) {
  const [tab, setTab] = useAtom(previewTabAtom);
  return (
    <div
      ref={ref}
      data-sheet-root
      data-studio-workspace
      className="flex max-lg:overflow-clip h-[calc(100dvh-3rem)] min-h-112 scroll-mt-12 flex-col lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden"
    >
      <h1 className="sr-only">{STUDIO_LABELS[mode]}</h1>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:contents">
        <div className="flex shrink-0 max-lg:flex-col lg:items-center gap-1.5 bg-background px-2 sm:px-4 pt-2 pb-2 lg:static lg:col-start-2 lg:row-start-1">
          {switcher}
          <SegmentedTabs
            value={tab}
            onValueChange={setTab}
            ariaLabel={STUDIO_COPY.preview.title}
            listClassName="max-lg:w-full"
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
        {children}
      </div>
      {controls}
    </div>
  );
}
