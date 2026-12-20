import { toMediaItem } from "@/lib/media/utils";
import type { MediaItem } from "@/lib/media/types";
import { completeAssetUpload, requestAssetUpload } from "./actions";

export type UploadAssetResult = { ok: true; item: MediaItem } | { ok: false; message: string };

/** Upload straight to signed storage, then confirm the asset with the engine. */
export async function uploadAssetFile(file: File): Promise<UploadAssetResult> {
  const ticket = await requestAssetUpload(file.type, file.size);

  if (!ticket.ok) return { ok: false, message: ticket.message };

  const response = await fetch(ticket.ticket.upload.url, {
    method: ticket.ticket.upload.method,
    headers: ticket.ticket.upload.headers,
    body: file,
  }).catch(() => null);

  if (!response?.ok) return { ok: false, message: "The file could not be uploaded." };

  const completed = await completeAssetUpload(ticket.ticket.asset.id);

  if (!completed.ok) return { ok: false, message: completed.message };

  const item = toMediaItem(completed.asset);

  if (!item) return { ok: false, message: "The uploaded asset is not ready yet." };

  return { ok: true, item };
}
