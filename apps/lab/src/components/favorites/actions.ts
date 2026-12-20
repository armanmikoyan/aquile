"use server";

import { USER_MEDIA_TAG } from "@/lib/media/constants";
import { updateTag } from "next/cache";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineSend } from "@/lib/engine/data";

export type SetFavoriteResult = { ok: true } | { ok: false; message: string };

/** Like or unlike one asset for the signed-in user. */
export async function setFavorite(assetId: string, favorite: boolean): Promise<SetFavoriteResult> {
  const result = await engineSend(`${ENGINE_PATHS.favorites}/${encodeURIComponent(assetId)}`, {
    method: favorite ? "PUT" : "DELETE",
  });

  if (!result.ok) return { ok: false, message: result.message };

  updateTag(USER_MEDIA_TAG);

  return { ok: true };
}
