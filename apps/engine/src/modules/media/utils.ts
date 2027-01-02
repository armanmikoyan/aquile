import { config } from "@/infra/config";
import { STORAGE_BUCKETS } from "@/infra/storage/constants";
import type { ObjectLocation, StorageBucket } from "@/infra/storage/types";
import type { ParseResult } from "@/shared/types";
import {
  isNonEmptyText,
  isOneOf,
  isRecord,
  isWholeNumber,
  parseFailure,
  parsePageQuery,
  toIsoString,
} from "@/shared/utils";
import {
  ASSET_ORIGINS,
  ASSET_STATUS,
  BYTES_PER_MB,
  MAX_UPLOAD_BYTES,
  MEDIA_ERRORS,
  MEDIA_KINDS,
  MEDIA_TYPES,
} from "./constants";
import type { AssetRow, AssetView, MediaAsset, MediaKind, MediaListQuery, UploadRequest } from "./types";

/** The accepted type for a content type, ignoring parameters such as `; codecs=...`. */
export function mediaType(contentType: string) {
  const base = contentType.split(";")[0]?.trim().toLowerCase() ?? "";

  return Object.hasOwn(MEDIA_TYPES, base) ? { contentType: base, ...MEDIA_TYPES[base] } : null;
}

/** The server picks every path: the owner's folder and the asset's own id. */
export function storageKey(ownerUserId: string, assetId: string, extension: string): string {
  return `${config.deployment()}/${ownerUserId}/${assetId}.${extension}`;
}

export function uploadLimitMessage(kind: MediaKind): string {
  return `A ${kind} upload can be up to ${MAX_UPLOAD_BYTES[kind] / BYTES_PER_MB} MB.`;
}

export function fitsUploadLimit(kind: MediaKind, sizeBytes: number): boolean {
  return sizeBytes > 0 && sizeBytes <= MAX_UPLOAD_BYTES[kind];
}

/** `?kind=` and `?origin=` alongside the usual page query. */
export function parseMediaListQuery(query: unknown): ParseResult<MediaListQuery> {
  const page = parsePageQuery(query);

  if (!page.ok) return page;

  const kind = isRecord(query) ? query.kind : undefined;
  const origin = isRecord(query) ? query.origin : undefined;
  const favorite = isRecord(query) ? query.favorite : undefined;
  let parsedKind: MediaKind | null = null;
  let parsedOrigin: MediaListQuery["origin"] = null;

  if (kind !== undefined) {
    if (!isOneOf(MEDIA_KINDS, kind)) return parseFailure(MEDIA_ERRORS.invalidKind);
    parsedKind = kind;
  }
  if (origin !== undefined) {
    if (!isOneOf(ASSET_ORIGINS, origin)) return parseFailure(MEDIA_ERRORS.invalidOrigin);
    parsedOrigin = origin;
  }
  if (favorite !== undefined) return parseFailure("Use the favorites collection.");

  return { ok: true, value: { ...page.value, kind: parsedKind, origin: parsedOrigin } };
}

export function parseUploadRequest(body: unknown): ParseResult<UploadRequest> {
  if (!isRecord(body)) return parseFailure(MEDIA_ERRORS.missingBody);

  const { contentType, sizeBytes } = body;

  if (!isNonEmptyText(contentType)) return parseFailure(MEDIA_ERRORS.invalidContentType);

  if (!isWholeNumber(sizeBytes) || sizeBytes === 0) return parseFailure(MEDIA_ERRORS.invalidSize);

  return { ok: true, value: { contentType, sizeBytes } };
}

export function mapAssetRow(row: AssetRow): MediaAsset {
  const sizeBytes = typeof row.size_bytes === "number" ? row.size_bytes : Number.parseInt(row.size_bytes, 10);

  return {
    id: row.id,
    ownerUserId: row.owner_user_id,
    kind: row.kind,
    origin: row.origin,
    contentType: row.content_type,
    sizeBytes: Number.isFinite(sizeBytes) ? sizeBytes : 0,
    storageKey: row.storage_key,
    width: row.width ?? null,
    height: row.height ?? null,
    durationMs: row.duration_ms ?? null,
    aspectRatio: row.aspect_ratio ?? null,
    completedAt: row.completed_at ? toIsoString(row.completed_at) : null,
    createdAt: toIsoString(row.created_at),
    generation: row.generation ?? null,
  };
}

export function toAssetView(
  asset: MediaAsset,
  download: { url: string; expiresAt: string | null } | null = null,
): AssetView {
  return {
    id: asset.id,
    isFavorite: asset.isFavorite,
    kind: asset.kind,
    origin: asset.origin,
    contentType: asset.contentType,
    sizeBytes: asset.sizeBytes,
    width: asset.width,
    height: asset.height,
    durationMs: asset.durationMs,
    aspectRatio: asset.aspectRatio,
    status: asset.completedAt ? ASSET_STATUS.ready : ASSET_STATUS.pending,
    createdAt: asset.createdAt,
    url: download?.url ?? null,
    urlExpiresAt: download?.expiresAt ?? null,
    generation: asset.generation ?? null,
  };
}

/** Shared assets (no owner) are the platform's own files; everything a user owns lives apart. */
export function bucketFor(asset: Pick<MediaAsset, "ownerUserId">): StorageBucket {
  return asset.ownerUserId === null ? STORAGE_BUCKETS.static : STORAGE_BUCKETS.media;
}

/** Where an asset's file lives in storage. */
export function objectLocation(asset: MediaAsset): ObjectLocation {
  return { bucket: bucketFor(asset), key: asset.storageKey };
}

/** Owners see their own assets; shared assets (no owner) are visible to everyone signed in. */
export function canView(asset: MediaAsset, viewerId: string): boolean {
  return asset.ownerUserId === null || asset.ownerUserId === viewerId;
}
