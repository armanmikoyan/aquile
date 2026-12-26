"use client";

import { MEDIA_FILTER_OPTIONS } from "@/lib/media/constants";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { EXPLORE_TOOLBAR_COPY } from "./constants";
import type { ExploreToolbarProps } from "./types";

export function ExploreToolbar({ kind, onKindChange, counts }: ExploreToolbarProps) {
  const options = MEDIA_FILTER_OPTIONS.map((option) => ({ ...option, count: counts?.[option.value] ?? null }));

  return (
    <div className="sticky top-12 z-20 -mx-page bg-background px-page py-2 sm:py-3">
      <SegmentedTabs
        value={kind}
        onValueChange={onKindChange}
        options={options}
        ariaLabel={EXPLORE_TOOLBAR_COPY.filterLabel}
        className="w-full sm:w-auto"
      />
    </div>
  );
}
