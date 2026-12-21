import "server-only";
import { favoritesPath, getFavorites } from "@/lib/favorites/query";
import type { EngineAssetPage, MediaItem } from "@/lib/media/types";
import { toMediaItem } from "@/lib/media/utils";
import { engineSend, engineUser } from "@/lib/engine/data";
import { MEDIA_PAGE_SIZE, mediaPath } from "./query";

export type MediaPageResult =
  | { ok: true; ownerId: string; items: MediaItem[]; nextCursor: string | null }
  | { ok: false; status: number; message: string };

function mapPage(page: EngineAssetPage | null) {
  return {
    items: (page?.assets ?? []).map(toMediaItem).filter((item) => item !== null),
    nextCursor: page?.nextCursor ?? null,
  };
}

/** Library routes reuse the private first page until the media tag changes. */
export async function firstMediaPage(source: "assets" | "favorites") {
  const page =
    source === "favorites"
      ? await getFavorites()
      : await engineUser<EngineAssetPage>(mediaPath({ limit: MEDIA_PAGE_SIZE }));
  return mapPage(page);
}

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

  return { ok: true, ownerId: result.data.ownerId, ...mapPage(result.data) };
}

export function loadFavoritePage(cursor: string | null) {
  return loadMediaPage({ cursor, favorite: true });
}
