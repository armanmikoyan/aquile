"use client";

import { MEDIA_FILTER_OPTIONS } from "@/lib/media/constants";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { EXPLORE_TOOLBAR_COPY } from "./constants";
import type { ExploreToolbarProps } from "./types";

export function ExploreToolbar({ kind, onKindChange }: ExploreToolbarProps) {
  return (
    <div className="py-2 sm:py-3">
      <SegmentedTabs
        compact
        value={kind}
        onValueChange={onKindChange}
        options={MEDIA_FILTER_OPTIONS}
        ariaLabel={EXPLORE_TOOLBAR_COPY.filterLabel}
        className="w-full sm:w-auto"
      />
    </div>
  );
}
