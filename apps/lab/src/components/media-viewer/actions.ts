"use server";

import { USER_MEDIA_TAG } from "@/lib/media/constants";
import { updateTag } from "next/cache";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineSend } from "@/lib/engine/data";

export type RemoveAssetResult = { ok: true } | { ok: false; message: string };

/** Remove one of the signed-in user's assets from the library and its stored object. */
export async function removeAsset(assetId: string): Promise<RemoveAssetResult> {
  const result = await engineSend(`${ENGINE_PATHS.media}/${encodeURIComponent(assetId)}`, { method: "DELETE" });

  if (!result.ok) return { ok: false, message: result.message };

  updateTag(USER_MEDIA_TAG);

  return { ok: true };
}
