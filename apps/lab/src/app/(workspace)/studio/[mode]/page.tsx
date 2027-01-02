import { taskFromPath } from "@/components/studio/studio-path";
import { StudioSkeleton } from "@/components/studio/studio-skeleton";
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
  params: Promise<{ mode: string; feature?: string }>;
  searchParams: Search;
}) {
  const { mode: segment, feature } = await params;
  const mode = GENERATION_MODES.find((value) => value === segment);

  if (!mode) notFound();
  const path = feature ? `/studio/${mode}/${feature}` : `/studio/${mode}`;
  if (feature && !taskFromPath(mode, path)) notFound();

  return (
    <Suspense fallback={<StudioSkeleton mode={mode} models={modelsForMode(studioModels, mode)} />}>
      <RequestedStudio mode={mode} path={path} searchParams={searchParams} />
    </Suspense>
  );
}

async function RequestedStudio({
  mode,
  path,
  searchParams,
}: {
  mode: GenerationMode;
  path: string;
  searchParams: Search;
}) {
  const models = modelsForMode(studioModels, mode);
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const key of ["model", "preset", "resolution", "prompt"]) {
    const value = params[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) query.set(key, first);
  }
  const task = taskFromPath(mode, path, query.get("preset"));
  if (task) query.set("task", task);
  return (
    <StudioRoute
      mode={mode}
      initialModels={models}
      initialSelection={resolveStudioSelection(mode, models, query)}
      historyPromise={studioHistory(mode)}
    />
  );
}
