import type { AssetGeneration } from "@aquile/contracts/media";
import type { PageQuery } from "@/shared/types";
import type { ASPECT_RATIOS, ASSET_ORIGINS, ASSET_STATUS, MEDIA_KINDS } from "./constants";

export type MediaKind = (typeof MEDIA_KINDS)[number];

export type AssetOrigin = (typeof ASSET_ORIGINS)[number];

export type AspectRatio = (typeof ASPECT_RATIOS)[number];

export type AssetStatus = (typeof ASSET_STATUS)[keyof typeof ASSET_STATUS];

export type { AssetGeneration, AssetGenerationInput } from "@aquile/contracts/media";

export interface MediaAsset {
  id: string;
  ownerUserId: string | null;
  kind: MediaKind;
  origin: AssetOrigin;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
  width: number | null;
  height: number | null;
  durationMs: number | null;
  aspectRatio: AspectRatio | null;
  favorite: boolean;
  completedAt: string | null;
  createdAt: string;
  generation?: AssetGeneration | null;
}

export interface AssetRow {
  id: string;
  owner_user_id: string | null;
  kind: MediaKind;
  origin: AssetOrigin;
  content_type: string;
  size_bytes: string | number;
  storage_key: string;
  width: number | null;
  height: number | null;
  duration_ms: number | null;
  aspect_ratio: AspectRatio | null;
  favorite: boolean;
  completed_at: Date | string | null;
  created_at: Date | string;
  generation?: AssetGeneration | null;
}

export interface UploadRequest {
  contentType: string;
  sizeBytes: number;
}

export interface NewAsset {
  id: string;
  ownerUserId: string;
  kind: MediaKind;
  origin: AssetOrigin;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
  width?: number | null;
  height?: number | null;
  durationMs?: number | null;
  aspectRatio?: AspectRatio | null;
}

/** An asset as the API returns it; `url` is set only once it is ready. */
export interface AssetView extends Omit<MediaAsset, "ownerUserId" | "storageKey" | "completedAt"> {
  status: AssetStatus;
  url: string | null;
  urlExpiresAt: string | null;
  generation?: AssetGeneration | null;
}

/** A file the server holds in memory, such as a provider's generation output. */
export interface OutputFile {
  contentType: string;
  body: Buffer;
  width?: number | null;
  height?: number | null;
  durationMs?: number | null;
  aspectRatio?: AspectRatio | null;
}

export interface MediaListQuery extends PageQuery {
  kind: MediaKind | null;
  origin: AssetOrigin | null;
  favorite: boolean | null;
}

export interface AssetPage {
  assets: AssetView[];
  nextCursor: string | null;
}

export interface UploadTicket {
  asset: AssetView;
  upload: {
    url: string;
    method: "PUT";
    headers: Record<string, string>;
  };
}
