import { Suspense } from "react";
import { resolveStudioSelection } from "@/components/studio/studio-selection";
import type { GenerationMode } from "@/lib/catalog/types";
import { studioModels } from "@/lib/catalog/snapshot";
import { modelsForMode } from "@/lib/catalog/options";
import { notFound } from "next/navigation";
import { StudioRoute } from "@/components/studio/studio-route";
import { GENERATION_MODES } from "@/components/studio/constants";
import { studioHistory } from "@/components/studio/query";

export const instant = false;

export function generateStaticParams() {
  return GENERATION_MODES.map((mode) => ({ mode }));
}

type Search = Promise<Record<string, string | string[] | undefined>>;
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Search;
}) {
  const { mode: segment } = await params;
  const mode = GENERATION_MODES.find((value) => value === segment);

  if (!mode) notFound();

  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-label="Loading studio"
          className="flex h-[calc(100dvh-3rem)] flex-col gap-2 p-2 sm:px-4 lg:grid lg:grid-cols-[24rem_1fr]"
        >
          <div className="skeleton-pulse h-11 rounded-lg bg-surface-inset lg:h-full" />
          <div className="skeleton-pulse h-9 rounded-lg bg-surface-inset lg:hidden" />
          <div className="skeleton-pulse flex-1 rounded-lg bg-surface" />
          <div className="skeleton-pulse h-44 rounded-lg bg-surface lg:hidden" />
        </div>
      }
    >
      <RequestedStudio mode={mode} searchParams={searchParams} />
    </Suspense>
  );
}

async function RequestedStudio({ mode, searchParams }: { mode: GenerationMode; searchParams: Search }) {
  const models = modelsForMode(studioModels, mode);
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const key of ["model", "task", "resolution", "prompt"]) {
    const value = params[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) query.set(key, first);
  }
  return (
    <StudioRoute
      mode={mode}
      initialModels={models}
      initialSelection={resolveStudioSelection(mode, models, query)}
      historyPromise={studioHistory(mode)}
    />
  );
}
