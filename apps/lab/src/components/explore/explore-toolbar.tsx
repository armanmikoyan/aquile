"use client";

import { MEDIA_FILTER_OPTIONS } from "@/lib/media/constants";
import { SearchInput } from "@/ui/search-input";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { EXPLORE_TOOLBAR_COPY } from "./constants";
import type { ExploreToolbarProps } from "./types";

export function ExploreToolbar({ kind, onKindChange, counts, query, onQueryChange }: ExploreToolbarProps) {
  const options = MEDIA_FILTER_OPTIONS.map((option) => ({ ...option, count: counts[option.value] }));

  return (
    <div className="sticky top-12 z-20 -mx-3 sm:-mx-5 bg-background px-3 py-2 sm:px-5 sm:py-3">
      <div className="flex items-center justify-between gap-2">
        <SegmentedTabs
          value={kind}
          onValueChange={onKindChange}
          options={options}
          ariaLabel={EXPLORE_TOOLBAR_COPY.filterLabel}
          className="shrink-0 max-md:[&_.tab-count]:hidden"
          listClassName="max-md:[&_[role=tab]]:px-2 max-md:[&_[role=tab]]:text-label"
        />

        <SearchInput
          value={query}
          onValueChange={onQueryChange}
          placeholder={EXPLORE_TOOLBAR_COPY.searchPlaceholder}
          ariaLabel={EXPLORE_TOOLBAR_COPY.searchLabel}
          className="flex-1 md:flex-none md:w-47.5"
        />
      </div>
    </div>
  );
}
