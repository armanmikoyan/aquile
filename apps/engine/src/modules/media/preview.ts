import { presignGetObject } from "@/infra/storage";
import type { ObjectLocation } from "@/infra/storage/types";
import { DOWNLOAD_URL_TTL_SECONDS } from "./constants";

const MAX_PREVIEWS = 1024;
const REFRESH_MARGIN_MS = 60_000;

type Preview = { url: string; expiresAt: string };
type Entry = { refreshAt: number; preview: Promise<Preview> };

const previews = new Map<string, Entry>();

async function signPreview(location: ObjectLocation, expiresAt: number): Promise<Preview> {
  const url = await presignGetObject({ ...location, expiresIn: DOWNLOAD_URL_TTL_SECONDS });

  return { url, expiresAt: new Date(expiresAt).toISOString() };
}

function remember(key: string, entry: Entry) {
  previews.delete(key);
  previews.set(key, entry);

  if (previews.size > MAX_PREVIEWS) {
    const oldest = previews.keys().next().value;
    if (oldest !== undefined) previews.delete(oldest);
  }
}

/** Call only after authorizing the read. Share the signed URL, never the access decision. */
export function previewUrl(location: ObjectLocation): Promise<Preview> {
  const key = JSON.stringify([location.bucket, location.key]);
  const now = Date.now();
  const cached = previews.get(key);

  if (cached && now < cached.refreshAt) return cached.preview;

  const expiresAt = now + DOWNLOAD_URL_TTL_SECONDS * 1000;
  const preview = signPreview(location, expiresAt);

  remember(key, { refreshAt: expiresAt - REFRESH_MARGIN_MS, preview });

  // A late failure must not evict a replacement signed in the meantime.
  void preview.catch(() => {
    if (previews.get(key)?.preview === preview) previews.delete(key);
  });

  return preview;
}

export function clearPreviewUrls() {
  previews.clear();
}
