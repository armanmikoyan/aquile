import type { MediaKind } from "./types";

export const MEDIA_KINDS = ["image", "video", "audio"] as const;

/** How an asset entered the library: the user uploaded a file, or the platform generated it. */
export const ASSET_ORIGINS = ["uploaded", "generated"] as const;

export const ASPECT_RATIOS = ["21:9", "16:9", "4:3", "4:5", "2:3", "1:1", "3:4", "9:16"] as const;

/** Each accepted content type, the kind it records and the file extension it is stored under. */
export const MEDIA_TYPES: Record<string, { kind: MediaKind; extension: string }> = {
  "image/png": { kind: "image", extension: "png" },
  "image/jpeg": { kind: "image", extension: "jpg" },
  "image/webp": { kind: "image", extension: "webp" },
  "video/mp4": { kind: "video", extension: "mp4" },
  "video/quicktime": { kind: "video", extension: "mov" },
  "video/webm": { kind: "video", extension: "webm" },
  "audio/mpeg": { kind: "audio", extension: "mp3" },
  "audio/wav": { kind: "audio", extension: "wav" },
  "audio/mp4": { kind: "audio", extension: "m4a" },
  "audio/ogg": { kind: "audio", extension: "ogg" },
  "audio/flac": { kind: "audio", extension: "flac" },
};

export const BYTES_PER_MB = 1024 * 1024;

export const MAX_UPLOAD_BYTES: Record<MediaKind, number> = {
  image: 20 * BYTES_PER_MB,
  video: 50 * BYTES_PER_MB,
  audio: 20 * BYTES_PER_MB,
};

/** How long a download URL works. */
export const DOWNLOAD_URL_TTL_SECONDS = 300;

/** How long a signed shared site asset URL works (6 days, under the 7-day S3 limit). */
export const SHARED_DOWNLOAD_URL_TTL_SECONDS = 6 * 24 * 60 * 60;

/** How long a signed upload URL works; the client uploads right after asking. */
export const UPLOAD_URL_TTL_SECONDS = 900;

/**
 * A user upload still pending this long after its URL expired was abandoned;
 * the sweeper deletes its object and its row.
 */
export const ABANDONED_UPLOAD_SECONDS = UPLOAD_URL_TTL_SECONDS + 3600;

export const UPLOAD_SWEEP_INTERVAL_MS = 15 * 60 * 1000;

/** Rows handled per sweep, so one pass never holds a long transaction. */
export const UPLOAD_SWEEP_BATCH = 100;

export const ASSET_STATUS = { pending: "pending", ready: "ready" } as const;

/** The browser sets `content-length` itself; the client only sends the signed type. */
export const UPLOAD_HEADERS = { contentType: "content-type" } as const;

export const MEDIA_ERRORS = {
  notFound: "Asset not found.",
  unsupportedType: "Upload a PNG, JPEG or WebP image, an MP4, MOV or WebM video, or MP3, WAV, M4A, OGG or FLAC audio.",
  notUploaded: "The file has not been uploaded yet.",
  mismatch: "The uploaded file does not match the type or size it was signed for.",
  missingBody: "Send contentType and sizeBytes.",
  invalidContentType: "contentType must be a MIME type such as image/png.",
  invalidSize: "sizeBytes must be a whole number of bytes above zero.",
  invalidKind: "kind must be image, video or audio.",
  invalidOrigin: "origin must be uploaded or generated.",
  invalidFavorite: "favorite must be true or false.",
  notReady: "That asset is not ready yet.",
} as const;
