import { getSite } from "@/lib/site/query";
import { resolvePresetItems, videoExamplePrompt } from "@/lib/site/utils";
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
import { notFound, redirect } from "next/navigation";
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
  if (mode === "image" && params.recreate !== undefined) redirect("/create/image");
  const query = new URLSearchParams();
  for (const key of ["model", "task", "resolution", "prompt", "recreate", "source", "upload", "duration", "aspect"]) {
    const value = params[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) query.set(key, first);
  }
  const id = query.get("recreate");
  const sourceId = query.get("source");
  const site = id === "example" && mode !== "audio" ? await getSite("explore") : null;
  const seed = site?.entries.explore?.items.find(
    (item) => item.kind === mode && (sourceId ? item.assetId === sourceId : item.prompt === query.get("prompt")),
  );
  const opening =
    mode === "video" && query.get("task") === "image_to_video" && seed?.openingAssetId
      ? site?.assets[seed.openingAssetId]
      : undefined;
  if (opening && seed) {
    query.set("prompt", videoExamplePrompt(seed.prompt));
    if (seed.model) query.set("model", seed.model);
    if (seed.duration) {
      const [minutes, seconds] = seed.duration.split(":");
      query.set("duration", String(Number(minutes) * 60 + Number(seconds)));
    }
    if (opening.aspectRatio) query.set("aspect", opening.aspectRatio);
  }
  const preset =
    opening && seed && site
      ? resolvePresetItems(
          [
            {
              ...seed,
              kind: "image",
              assetId: opening.id,
              title: "Opening frame",
              posterAssetId: opening.id,
              wallAssetId: undefined,
              openingAssetId: undefined,
              duration: undefined,
            },
          ],
          site.assets,
        )[0]
      : seed && site
        ? resolvePresetItems([seed], site.assets)[0]
        : undefined;
  if (!opening && preset && (preset.kind === "image" || !seed?.model.trim())) query.set("model", preset.model);
  const valid = id && ASSET_ID_PATTERN.test(id);
  const useAsset = mode !== "audio" || query.get("upload") === "1";
  const asset =
    valid && useAsset ? (await engineGet<{ asset: EngineAsset }>(`${ENGINE_PATHS.media}/${id}`))?.asset : null;
  const generation =
    valid && !useAsset
      ? (await engineGet<GenerationResponse>(`${ENGINE_PATHS.media}/${id}/generation`))?.generation
      : undefined;
  const recreation = id
    ? recreateSelection(
        mode,
        models,
        query,
        generation,
        asset?.kind === mode && asset.url ? asset : preset && site ? site.assets[preset.id] : undefined,
        opening,
      )
    : null;
  if (
    id &&
    mode !== "audio" &&
    !recreation?.sceneId &&
    !recreation?.inputs.some((input) => input.role === "first_frame")
  ) {
    return (
      <p role="alert" className="p-4 text-label text-muted-foreground">
        This scene is unavailable or has no compatible editor. Choose another image or video.
      </p>
    );
  }
  return (
    <StudioRoute
      recreation={recreation}
      recreationPreset={preset}
      mode={mode}
      initialModels={models}
      initialSelection={recreation ?? resolveStudioSelection(mode, models, query)}
      historyPromise={studioHistory(mode)}
    />
  );
}
