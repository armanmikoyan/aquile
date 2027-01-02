import { inspectMedia } from "./inspect";
import type { Transaction } from "@/infra/database/types";
import { randomUUID } from "node:crypto";
import { logger } from "@/infra/logger";
import * as storage from "@/infra/storage";
import {
  conflict,
  contentTooLarge,
  isoAfterSeconds,
  isUuid,
  notFound,
  toPage,
  unprocessable,
  unsupportedMediaType,
} from "@/shared/utils";
import {
  ABANDONED_UPLOAD_SECONDS,
  DOWNLOAD_URL_TTL_SECONDS,
  MEDIA_ERRORS,
  UPLOAD_HEADERS,
  UPLOAD_SWEEP_BATCH,
  UPLOAD_SWEEP_INTERVAL_MS,
  UPLOAD_URL_TTL_SECONDS,
} from "./constants";
import { previewUrl } from "./preview";
import * as repository from "./repository";
import type {
  AssetPage,
  AssetView,
  MediaAsset,
  MediaListQuery,
  OutputFile,
  UploadRequest,
  UploadTicket,
} from "./types";
import {
  bucketFor,
  canView,
  fitsUploadLimit,
  mediaType,
  objectLocation,
  storageKey,
  toAssetView,
  uploadLimitMessage,
} from "./utils";

async function findAsset(assetId: string): Promise<MediaAsset | null> {
  return isUuid(assetId) ? repository.findById(assetId) : null;
}

/** A ready asset with a URL: the permanent public one when its bucket has it, else a signed one. */
async function signedView(
  asset: MediaAsset,
  ttlSeconds = DOWNLOAD_URL_TTL_SECONDS,
  responseContentDisposition?: string,
): Promise<AssetView> {
  const publicUrl = responseContentDisposition ? null : storage.publicObjectUrl(objectLocation(asset));

  if (publicUrl) return toAssetView(asset, { url: publicUrl, expiresAt: null });

  if (!responseContentDisposition && ttlSeconds === DOWNLOAD_URL_TTL_SECONDS)
    return toAssetView(asset, await previewUrl(objectLocation(asset)));

  const url = await storage.presignGetObject({
    ...objectLocation(asset),
    expiresIn: ttlSeconds,
    ...(responseContentDisposition ? { responseContentDisposition } : {}),
  });

  return toAssetView(asset, { url, expiresAt: isoAfterSeconds(new Date(), ttlSeconds) });
}

function downloadDisposition(asset: MediaAsset): string {
  const extension = mediaType(asset.contentType)?.extension ?? "bin";

  return `attachment; filename="aquile-${asset.id}.${extension}"`;
}

/** Sign the reference inputs embedded in a page of assets so the viewer can play them immediately. */
async function withGenerationInputUrls(assets: MediaAsset[], viewerId: string): Promise<AssetView[]> {
  const inputIds = new Set<string>();

  for (const asset of assets) {
    for (const input of asset.generation?.inputs ?? []) inputIds.add(input.assetId);
  }

  const views = await Promise.all(assets.map((asset) => signedView(asset)));
  const urls = new Map(views.map((view) => [view.id, view.url]));
  for (const id of urls.keys()) inputIds.delete(id);

  for (const input of await getVisibleAssets(viewerId, [...inputIds])) urls.set(input.id, input.url);

  return views.map((view) => {
    if (!view.generation) return view;

    return {
      ...view,
      generation: {
        ...view.generation,
        inputs: view.generation.inputs.map((input) => ({ ...input, url: urls.get(input.assetId) ?? null })),
      },
    };
  });
}

/** Check the declared type and size, then sign a one-time upload to a path the server picks. */
export async function requestUpload(ownerUserId: string, request: UploadRequest): Promise<UploadTicket> {
  const type = mediaType(request.contentType);

  if (!type) throw unsupportedMediaType(MEDIA_ERRORS.unsupportedType);

  if (!fitsUploadLimit(type.kind, request.sizeBytes)) throw contentTooLarge(uploadLimitMessage(type.kind));

  const id = randomUUID();
  const key = storageKey(ownerUserId, id, type.extension);
  const url = await storage.presignPutObject({
    bucket: bucketFor({ ownerUserId }),
    key,
    contentType: type.contentType,
    contentLength: request.sizeBytes,
    expiresIn: UPLOAD_URL_TTL_SECONDS,
  });
  const asset = await repository.insert({
    id,
    ownerUserId,
    kind: type.kind,
    origin: "uploaded",
    contentType: type.contentType,
    sizeBytes: request.sizeBytes,
    storageKey: key,
  });

  return {
    asset: toAssetView(asset),
    upload: { url, method: "PUT", headers: { [UPLOAD_HEADERS.contentType]: type.contentType } },
  };
}

/**
 * Trust the stored object, not the request: its real type must match the one
 * signed for and its real size must fit the kind's limit, or it is removed.
 */
export async function completeUpload(ownerUserId: string, assetId: string): Promise<AssetView> {
  const asset = await findAsset(assetId);

  if (!asset || asset.ownerUserId !== ownerUserId) throw notFound(MEDIA_ERRORS.notFound);

  if (asset.completedAt) return signedView(asset);
  if (asset.origin === "generated") throw notFound(MEDIA_ERRORS.notFound);

  const stored = await storage.headObject(objectLocation(asset));

  if (!stored) throw conflict(MEDIA_ERRORS.notUploaded);

  const storedType = stored.contentType ? mediaType(stored.contentType) : null;

  if (storedType?.contentType !== asset.contentType || !fitsUploadLimit(asset.kind, stored.contentLength)) {
    await storage.deleteObject(objectLocation(asset));

    throw unprocessable(MEDIA_ERRORS.mismatch);
  }

  const object = await storage.getObject(objectLocation(asset), stored.contentLength);
  if (!object || object.body.length !== stored.contentLength) throw conflict(MEDIA_ERRORS.notUploaded);

  const metadata = await inspectMedia(object.body, asset.contentType);
  const ready = await repository.markCompleted(asset.id, stored.contentLength, metadata);
  if (!ready) throw notFound(MEDIA_ERRORS.notFound);
  return signedView(ready);
}

/** One page of the signed-in user's ready assets, newest first, each with a short-lived signed URL. */
export async function listAssets(ownerUserId: string, query: MediaListQuery): Promise<AssetPage> {
  const rows = await repository.listForOwner(ownerUserId, query.limit + 1, query.cursor, query.kind, query.origin);
  const page = toPage(rows, query.limit);

  return {
    assets: await withGenerationInputUrls(page.items, ownerUserId),
    nextCursor: page.nextCursor,
  };
}

/** A ready asset with a short-lived URL; an owner also sees a pending upload, without one. */
export async function getAsset(viewerId: string, assetId: string): Promise<AssetView> {
  const asset = await findAsset(assetId);

  if (!asset || !canView(asset, viewerId)) throw notFound(MEDIA_ERRORS.notFound);

  if (asset.completedAt) {
    const views = await withGenerationInputUrls([asset], viewerId);

    return views[0]!;
  }

  if (asset.ownerUserId === viewerId) return toAssetView(asset);

  throw notFound(MEDIA_ERRORS.notFound);
}

/** A ready asset as a download: a signed URL whose response asks the browser to save the file. */
export async function getDownload(viewerId: string, assetId: string): Promise<AssetView> {
  const asset = await findAsset(assetId);

  if (!asset || !canView(asset, viewerId)) throw notFound(MEDIA_ERRORS.notFound);

  if (!asset.completedAt) throw unprocessable(MEDIA_ERRORS.notReady);

  return signedView(asset, DOWNLOAD_URL_TTL_SECONDS, downloadDisposition(asset));
}

/** Stage an output before storage I/O. Only the winning generation attempt publishes it. */
export async function registerOutput(ownerUserId: string, file: OutputFile): Promise<AssetView> {
  const type = mediaType(file.contentType);

  if (!type) throw unsupportedMediaType(MEDIA_ERRORS.unsupportedType);

  const metadata = await inspectMedia(file.body, type.contentType);
  const id = randomUUID();
  const key = storageKey(ownerUserId, id, type.extension);

  const asset = await repository.insert({
    id,
    ownerUserId,
    kind: type.kind,
    origin: "generated",
    contentType: type.contentType,
    sizeBytes: file.body.length,
    storageKey: key,
    width: metadata.width ?? file.width ?? null,
    height: metadata.height ?? file.height ?? null,
    durationMs: metadata.durationMs ?? file.durationMs ?? null,
    aspectRatio: file.aspectRatio ?? null,
  });
  await storage.putObject({ bucket: bucketFor({ ownerUserId }), key, body: file.body, contentType: type.contentType });

  return toAssetView(asset);
}

export async function publishOutput(id: string, tx: Transaction) {
  if (!(await repository.publishOutput(id, tx))) throw conflict("Output expired before publication.");
}

/** Remove one of the owner's assets: the row first, then its stored object. */
export async function deleteOwnedAsset(ownerUserId: string, assetId: string, tx?: Transaction): Promise<void> {
  if (tx) return repository.deleteOwned(assetId, ownerUserId, tx);
  const asset = await findAsset(assetId);

  if (!asset || asset.ownerUserId !== ownerUserId) return;

  await repository.deleteOwned(asset.id, ownerUserId);

  try {
    await storage.deleteObject(objectLocation(asset));
    await repository.acknowledgeDeletion(asset.id);
  } catch (error) {
    logger.warn({ err: error, assetId }, "Could not remove deleted asset object");
  }
}

/** Ready shared assets, such as seeded site media, each with a signed URL. */
export async function getSharedAssets(assetIds: string[], ttlSeconds = DOWNLOAD_URL_TTL_SECONDS): Promise<AssetView[]> {
  const ids = [...new Set(assetIds)].filter(isUuid);

  if (ids.length === 0) return [];

  const assets = await repository.findSharedReady(ids);

  return Promise.all(assets.map((asset) => signedView(asset, ttlSeconds)));
}

/** One shared, ready system asset; owned and missing assets both read as 404. */
export async function getSharedAsset(assetId: string): Promise<AssetView> {
  if (!isUuid(assetId)) throw notFound(MEDIA_ERRORS.notFound);

  const assets = await repository.findSharedReady([assetId]);
  const asset = assets[0];

  if (!asset) throw notFound(MEDIA_ERRORS.notFound);

  return signedView(asset);
}

/**
 * Ready assets the user may see: system media and their own uploads and
 * generations. Used for likes, which are personal but work for any visible
 * asset.
 */
export async function getVisibleAssets(
  ownerUserId: string,
  assetIds: string[],
  ttlSeconds = DOWNLOAD_URL_TTL_SECONDS,
): Promise<AssetView[]> {
  const ids = [...new Set(assetIds)].filter(isUuid);

  if (ids.length === 0) return [];

  const assets = await repository.findVisibleReady(ownerUserId, ids);

  return Promise.all(assets.map((asset) => signedView(asset, ttlSeconds)));
}

/** One ready asset the user may see; a missing or someone else's asset reads as 404. */
export async function getVisibleAsset(ownerUserId: string, assetId: string): Promise<AssetView> {
  if (!isUuid(assetId)) throw notFound(MEDIA_ERRORS.notFound);

  const assets = await repository.findVisibleReady(ownerUserId, [assetId]);
  const asset = assets[0];

  if (!asset) throw notFound(MEDIA_ERRORS.notFound);

  return signedView(asset);
}

/**
 * Claim expired uploads and retry previously queued object deletions.
 */
export async function sweepAbandonedUploads(): Promise<number> {
  const abandoned = await repository.claimDeletions(ABANDONED_UPLOAD_SECONDS, UPLOAD_SWEEP_BATCH);

  let removed = 0;
  for (const asset of abandoned) {
    try {
      await storage.deleteObject({ bucket: "media", key: asset.storageKey });
      await repository.acknowledgeDeletion(asset.id);
      removed++;
    } catch (error) {
      logger.warn({ err: error, assetId: asset.id }, "Storage deletion will retry");
    }
  }

  return removed;
}

/** One logged pass; a failure waits for the next interval instead of stopping the sweeper. */
async function sweepOnce(): Promise<void> {
  try {
    const removed = await sweepAbandonedUploads();

    if (removed > 0) logger.info({ removed }, "Removed abandoned uploads");
  } catch (error) {
    logger.warn({ err: error }, "Upload sweep failed");
  }
}

/** Sweep on start and then on an interval until the signal aborts. */
export function runUploadSweeper(signal: AbortSignal): void {
  void sweepOnce();
  const timer = setInterval(() => void sweepOnce(), UPLOAD_SWEEP_INTERVAL_MS);

  signal.addEventListener("abort", () => clearInterval(timer), { once: true });
}
