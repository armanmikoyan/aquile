"use client";

import { MEDIA_FILTER_OPTIONS } from "@/lib/media/constants";
import { SearchInput } from "@/ui/search-input";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { EXPLORE_TOOLBAR_COPY } from "./constants";
import type { ExploreToolbarProps } from "./types";

export function ExploreToolbar({ kind, onKindChange, counts, query, onQueryChange }: ExploreToolbarProps) {
  const options = MEDIA_FILTER_OPTIONS.map((option) => ({ ...option, count: counts[option.value] }));

  return (
    <div className="relative -mx-5 bg-background px-5 py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedTabs
          value={kind}
          onValueChange={onKindChange}
          options={options}
          ariaLabel={EXPLORE_TOOLBAR_COPY.filterLabel}
          className="min-w-0"
        />

        <SearchInput
          value={query}
          onValueChange={onQueryChange}
          placeholder={EXPLORE_TOOLBAR_COPY.searchPlaceholder}
          ariaLabel={EXPLORE_TOOLBAR_COPY.searchLabel}
          className="min-w-0 sm:w-47.5 sm:flex-none"
        />
      </div>
    </div>
  );
}
