"use client";

import { Suspense, useEffect, useState } from "react";
import { notFound, useParams } from "next/navigation";
import { useAtomValue } from "jotai";
import { shellChromeAtom } from "@/app/shell-state";
import type { MediaItem } from "@/components/media-card/types";
import { getStudioBootstrap } from "./actions";
import { GENERATION_MODES, STUDIO_LABELS } from "./constants";
import { Studio } from "./index";
import { StudioSkeleton } from "./studio-skeleton";
import type { GenerationMode, ModelOption, StudioRender } from "./types";
import { generationToRender } from "./utils";

type StudioUserData = {
  assets: MediaItem[];
  assetsCursor: string | null;
  favorites: MediaItem[];
  favoritesCursor: string | null;
  balance: number;
  generations: StudioRender[];
  generationsCursor: string | null;
};

const EMPTY_USER_DATA: StudioUserData = {
  assets: [],
  assetsCursor: null,
  favorites: [],
  favoritesCursor: null,
  balance: 0,
  generations: [],
  generationsCursor: null,
};

/** Loads the signed-in user's media and history after the studio shell is already interactive. */
function useStudioBootstrap(mode: GenerationMode, models: readonly ModelOption[]): StudioUserData {
  const [data, setData] = useState(EMPTY_USER_DATA);

  useEffect(() => {
    let cancelled = false;
    const names = new Map(models.map((model) => [model.id, model.displayName]));

    void (async () => {
      try {
        const bootstrap = await getStudioBootstrap(mode);
        if (cancelled) return;

        setData({
          assets: bootstrap.assets,
          assetsCursor: bootstrap.assetsCursor,
          favorites: bootstrap.favorites,
          favoritesCursor: bootstrap.favoritesCursor,
          balance: bootstrap.balance,
          generations: bootstrap.generations.map((generation) =>
            generationToRender(generation, names.get(generation.modelId) ?? "Generated"),
          ),
          generationsCursor: bootstrap.generationsCursor,
        });
      } catch {
        // Stay usable signed out or offline with empty media.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [mode, models]);

  return data;
}

function ResolvedStudio({ mode }: { mode: GenerationMode }) {
  const chrome = useAtomValue(shellChromeAtom);
  const { models, takes, presets } = chrome.studio;
  const user = useStudioBootstrap(mode, models);

  return (
    <>
      <title>{`${STUDIO_LABELS[mode]} — Wildscape.ai`}</title>
      <Studio
        initialMode={mode}
        models={models}
        takes={takes[mode]}
        presets={presets}
        assets={user.assets}
        favorites={user.favorites}
        initialAssetsCursor={user.assetsCursor}
        initialFavoritesCursor={user.favoritesCursor}
        balance={user.balance}
        initialGenerations={user.generations}
        initialGenerationsCursor={user.generationsCursor}
      />
    </>
  );
}

/**
 * The studio reads its mode from the URL and its catalog from the already-loaded
 * app chrome, so the page is the same static shell for every mode and a menu
 * selection renders immediately instead of waiting for a server round trip.
 */
export function StudioRoute() {
  const { mode: segment } = useParams<{ mode: string }>();
  const mode = GENERATION_MODES.includes(segment as GenerationMode) ? (segment as GenerationMode) : null;

  if (!mode) notFound();

  return (
    <Suspense fallback={<StudioSkeleton />}>
      <ResolvedStudio key={mode} mode={mode} />
    </Suspense>
  );
}
