import { config } from "@/infra/config";
import type { Transaction } from "@/infra/database/types";
import { pageRow } from "@/shared/utils";
import { query } from "@/infra/database";
import type { AssetRow, MediaAsset, MediaKind, NewAsset } from "./types";
import { mapAssetRow } from "./utils";

import { columns, selectColumns } from "./projections";

function privatePrefix() {
  return config.deployment() + "/";
}

/** Stage an asset before uploading its object. */
export async function insert(asset: NewAsset): Promise<MediaAsset> {
  const rows = await query<AssetRow>(
    `insert into media_assets
       (id, owner_user_id, kind, origin, content_type, size_bytes, storage_key, width, height, duration_ms, aspect_ratio)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     returning ${columns}`,
    [
      asset.id,
      asset.ownerUserId,
      asset.kind,
      asset.origin,
      asset.contentType,
      asset.sizeBytes,
      asset.storageKey,
      asset.width ?? null,
      asset.height ?? null,
      asset.durationMs ?? null,
      asset.aspectRatio ?? null,
    ],
  );

  return mapAssetRow(rows[0]);
}

export async function findById(id: string): Promise<MediaAsset | null> {
  const rows = await query<AssetRow>(
    `select ${selectColumns} from media_assets where id = $1 and (owner_user_id is null or starts_with(storage_key, $2))`,
    [id, privatePrefix()],
  );

  return rows[0] ? mapAssetRow(rows[0]) : null;
}

/** A user's ready assets, newest first, starting after the asset a previous page ended on. */
export async function listForOwner(
  ownerUserId: string,
  limit: number,
  afterId: string | null,
  kind: MediaKind | null,
  origin: NewAsset["origin"] | null,
): Promise<MediaAsset[]> {
  const rows = await query<AssetRow & { boundary: string; liked: boolean }>(
    `select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as boundary, exists(select 1 from favorite_assets f where f.user_id=$1 and f.asset_id=media_assets.id) as liked, ${selectColumns}
     from media_assets
     where owner_user_id = $1 and starts_with(storage_key, $6)
       and completed_at is not null
       and (
         $3::text is null
         or (created_at, id) < (split_part($3,'~',2)::timestamptz, split_part($3,'~',1)::uuid)
       )
       and ($4::text is null or kind = $4)
       and ($5::text is null or origin = $5)
     order by created_at desc, id desc
     limit $2`,
    [ownerUserId, limit, afterId, kind, origin, privatePrefix()],
  );

  return rows.map((row) => pageRow({ ...mapAssetRow(row), isFavorite: row.liked }, row.boundary));
}

/** Shared assets (no owner) whose upload has been checked. */
export async function findSharedReady(ids: string[]): Promise<MediaAsset[]> {
  const rows = await query<AssetRow>(
    `select ${columns}
     from media_assets
     where id = any($1::uuid[]) and owner_user_id is null and completed_at is not null`,
    [ids],
  );

  return rows.map(mapAssetRow);
}

/** Ready assets a user may see: shared system assets plus their own uploads and generations. */
export async function findVisibleReady(ownerUserId: string, ids: string[]): Promise<MediaAsset[]> {
  const rows = await query<AssetRow>(
    `select ${selectColumns}
     from media_assets
     where id = any($2::uuid[])
       and completed_at is not null
       and (owner_user_id is null or (owner_user_id = $1 and starts_with(storage_key, $3)))`,
    [ownerUserId, ids, privatePrefix()],
  );

  return rows.map(mapAssetRow);
}

/** Row locks make completion and expiration mutually exclusive. The delete trigger queues storage cleanup. */
export async function claimDeletions(olderThanSeconds: number, limit: number) {
  const prefix = privatePrefix();
  await query(
    `delete from media_assets where id in (
 select id from media_assets where completed_at is null and owner_user_id is not null
 and starts_with(storage_key, $3)
 and created_at < now()-make_interval(secs=>$1)
 order by created_at limit $2 for update skip locked)`,
    [olderThanSeconds, limit, prefix],
  );
  return query<{ id: string; storageKey: string }>(
    `update media_deletions set retry_after=now()+interval '10 minutes'
 where id in (select id from media_deletions where retry_after<=now() and starts_with(storage_key, $2)
 order by retry_after limit $1 for update skip locked)
 returning id,storage_key as "storageKey"`,
    [limit, prefix],
  );
}

export async function acknowledgeDeletion(id: string) {
  await query("delete from media_deletions where id=$1", [id]);
}

/** Drop one of a user's assets, such as a removed generation's output. */
export async function deleteOwned(id: string, ownerUserId: string, tx?: Transaction): Promise<void> {
  await (tx ?? { query }).query(
    `delete from media_assets where id = $1 and owner_user_id = $2 and starts_with(storage_key, $3)`,
    [id, ownerUserId, privatePrefix()],
  );
}

/** Record the checked size and mark the upload complete; a second call keeps the first time. */
export async function markCompleted(
  id: string,
  sizeBytes: number,
  metadata?: Pick<MediaAsset, "width" | "height" | "durationMs">,
): Promise<MediaAsset | null> {
  const rows = await query<AssetRow>(
    `update media_assets
     set size_bytes = $2, width = $3, height = $4, duration_ms = $5, completed_at = coalesce(completed_at, now())
     where id = $1 and starts_with(storage_key, $6)
     returning ${columns}`,
    [id, sizeBytes, metadata?.width, metadata?.height, metadata?.durationMs, privatePrefix()],
  );

  return rows[0] ? mapAssetRow(rows[0]) : null;
}

export async function publishOutput(id: string, tx: Transaction) {
  const rows = await tx.query(
    "update media_assets set completed_at=now() where id=$1 and origin='generated' and starts_with(storage_key, $2) and completed_at is null returning id",
    [id, privatePrefix()],
  );
  return rows.length === 1;
}
