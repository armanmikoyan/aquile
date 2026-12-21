"use server";

import { USER_MEDIA_TAG } from "@/lib/media/constants";
import { updateTag } from "next/cache";
import type { EngineAsset } from "@/lib/media/types";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineSend } from "@/lib/engine/data";

type UploadTicket = {
  asset: EngineAsset;
  upload: { url: string; method: "PUT"; headers: Record<string, string> };
};

export type RequestAssetUploadResult = { ok: true; ticket: UploadTicket } | { ok: false; message: string };

export type CompleteAssetUploadResult = { ok: true; asset: EngineAsset } | { ok: false; message: string };

/** Ask the engine to sign a direct upload; the file itself never passes through Next. */
export async function requestAssetUpload(contentType: string, sizeBytes: number): Promise<RequestAssetUploadResult> {
  const result = await engineSend<UploadTicket>(`${ENGINE_PATHS.media}/uploads`, {
    method: "POST",
    body: { contentType, sizeBytes },
  });

  if (!result.ok) return { ok: false, message: result.message };

  return { ok: true, ticket: result.data };
}

/** Confirm the object landed in storage and make the asset available to the account. */
export async function completeAssetUpload(assetId: string): Promise<CompleteAssetUploadResult> {
  const result = await engineSend<{ asset: EngineAsset }>(
    `${ENGINE_PATHS.media}/uploads/${encodeURIComponent(assetId)}/completion`,
    { method: "PUT" },
  );

  if (!result.ok) return { ok: false, message: result.message };

  updateTag(USER_MEDIA_TAG);

  return { ok: true, asset: result.data.asset };
}
