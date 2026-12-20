import "server-only";
import { favoritesPath } from "@/lib/favorites/query";

import type { EngineAssetPage, MediaItem } from "@/components/media-card/types";
import { toMediaItem } from "@/components/media-card/utils";
import { engineSend } from "@/lib/engine/data";
import { MEDIA_PAGE_SIZE, mediaPath } from "./query";

export type MediaPageResult =
  | { ok: true; items: MediaItem[]; nextCursor: string | null }
  | { ok: false; status: number; message: string };

/** One older page of the signed-in user's library, for a list that keeps loading in view. */
export async function loadMediaPage({
  cursor,
  favorite = false,
}: {
  cursor: string | null;
  favorite?: boolean;
}): Promise<MediaPageResult> {
  const result = await engineSend<EngineAssetPage>(
    favorite ? favoritesPath(cursor) : mediaPath({ cursor, limit: MEDIA_PAGE_SIZE }),
    {},
  );

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  return {
    ok: true,
    items: result.data.assets.map(toMediaItem).filter((item): item is MediaItem => item !== null),
    nextCursor: result.data.nextCursor,
  };
}
export function loadFavoritePage(cursor: string | null) {
  return loadMediaPage({ cursor, favorite: true });
}
