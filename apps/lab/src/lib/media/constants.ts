import type { MediaCategory, MediaFilter } from "./types";

export const MEDIA_CARD_COPY = {
  upload: "upload",
  uploadModel: "Upload",
  generation: "generation",
  generatedModel: "Generated",
};

export const UPLOAD_CATEGORY: MediaCategory = "Cinematic";
export const MEDIA_DATE_LOCALE = "en-US";

export const MEDIA_FILTER_OPTIONS: { value: MediaFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "video", label: "Video" },
  { value: "image", label: "Image" },
];

/** Maximum number of generation IDs accepted by an Engine status read. */
export const STATUS_BATCH_SIZE = 20;

export const ASSET_ID_PATTERN = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export const USER_MEDIA_TAG = "user-media";
