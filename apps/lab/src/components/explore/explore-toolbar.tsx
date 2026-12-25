"use client";

import { MEDIA_FILTER_OPTIONS } from "@/lib/media/constants";
import { SearchInput } from "@/ui/search-input";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { EXPLORE_TOOLBAR_COPY } from "./constants";
import type { ExploreToolbarProps } from "./types";

export function ExploreToolbar({ kind, onKindChange, counts, query, onQueryChange }: ExploreToolbarProps) {
  const options = MEDIA_FILTER_OPTIONS.map((option) => ({ ...option, count: counts[option.value] }));

  return (
    <div className="sticky top-12 z-20 -mx-page bg-background px-page py-2 sm:py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedTabs
          value={kind}
          onValueChange={onKindChange}
          options={options}
          ariaLabel={EXPLORE_TOOLBAR_COPY.filterLabel}
          className="w-full sm:w-auto"
          listClassName="max-sm:h-10 max-sm:w-full max-sm:[&_[role=tab]]:h-full max-sm:[&_[role=tab]]:flex-1 max-sm:[&_[role=tab]]:justify-center max-sm:[&_[role=tab]]:px-3 max-sm:[&_[role=tab]]:text-label max-md:[&_.tab-count]:hidden"
        />

        <SearchInput
          value={query}
          onValueChange={onQueryChange}
          placeholder={EXPLORE_TOOLBAR_COPY.searchPlaceholder}
          ariaLabel={EXPLORE_TOOLBAR_COPY.searchLabel}
          className="w-full sm:flex-1 md:flex-none md:w-47.5"
        />
      </div>
    </div>
  );
}
