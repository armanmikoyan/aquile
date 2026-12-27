import { recreateSelection } from "@/components/studio/recreate-selection";
import { engineGet } from "@/lib/engine/data";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { ASSET_ID_PATTERN } from "@/lib/media/constants";
import type { EngineAsset } from "@/lib/media/types";
import type { GenerationResponse } from "@/lib/generations/types";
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
  params: Promise<{ mode: string }>;
  searchParams: Search;
}) {
  const { mode: segment } = await params;
  const mode = GENERATION_MODES.find((value) => value === segment);

  if (!mode) notFound();

  return (
    <Suspense fallback={<StudioSkeleton mode={mode} models={modelsForMode(studioModels, mode)} />}>
      <RequestedStudio mode={mode} searchParams={searchParams} />
    </Suspense>
  );
}

async function RequestedStudio({ mode, searchParams }: { mode: GenerationMode; searchParams: Search }) {
  const models = modelsForMode(studioModels, mode);
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const key of ["model", "task", "resolution", "prompt", "recreate", "upload", "duration", "aspect"]) {
    const value = params[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) query.set(key, first);
  }
  const id = query.get("recreate");
  const valid = id && ASSET_ID_PATTERN.test(id);
  const upload = query.get("upload") === "1";
  const asset =
    valid && upload ? (await engineGet<{ asset: EngineAsset }>(`${ENGINE_PATHS.media}/${id}`))?.asset : null;
  const generation =
    valid && !upload
      ? (await engineGet<GenerationResponse>(`${ENGINE_PATHS.media}/${id}/generation`))?.generation
      : undefined;
  const recreation = id
    ? recreateSelection(mode, models, query, generation, asset?.kind === mode && asset.url ? asset.id : undefined)
    : null;
  return (
    <StudioRoute
      recreation={recreation}
      mode={mode}
      initialModels={models}
      initialSelection={recreation ?? resolveStudioSelection(mode, models, query)}
      historyPromise={studioHistory(mode)}
    />
  );
}
