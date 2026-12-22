"use client";
import { AssetsSourceFilter } from "./assets-source-filter";
import type { AssetsToolbarProps } from "./types";

export function AssetsToolbar({ source, counts, onSourceChange }: AssetsToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 py-2 sm:mt-4">
      <AssetsSourceFilter source={source} counts={counts} onSourceChange={onSourceChange} />
    </div>
  );
}
