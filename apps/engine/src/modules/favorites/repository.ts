import { config } from "@/infra/config";
import { pageRow } from "@/shared/utils";
import { query } from "@/infra/database";
import type { Favorite, FavoriteRow } from "./types";

function mapFavoriteRow(row: FavoriteRow): Favorite {
  return {
    userId: row.user_id,
    assetId: row.asset_id,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

/** Save an asset to the user's favorites; liking it twice is harmless. */
export async function add(userId: string, assetId: string): Promise<void> {
  await query(
    `insert into favorite_assets (user_id, asset_id)
     values ($1, $2)
     on conflict (user_id, asset_id) do nothing`,
    [userId, assetId],
  );
}

/** Remove an asset from the user's favorites; unliking one that is not saved is harmless. */
export async function remove(userId: string, assetId: string): Promise<void> {
  await query(
    `delete from favorite_assets where user_id = $1 and asset_id = $2
    and exists (select 1 from media_assets m where m.id = $2
      and (m.owner_user_id is null or (m.owner_user_id = $1 and starts_with(m.storage_key, $3))))`,
    [userId, assetId, config.deployment() + "/"],
  );
}

/** A user's favorites, newest first, starting after the asset a previous page ended on. */
export async function listForUser(userId: string, limit: number, afterAssetId: string | null): Promise<Favorite[]> {
  const rows = await query<FavoriteRow & { boundary: string }>(
    `select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as boundary, user_id, asset_id, created_at
     from favorite_assets
     where user_id = $1
       and exists (
         select 1 from media_assets m where m.id = favorite_assets.asset_id and m.completed_at is not null
           and (m.owner_user_id is null or (m.owner_user_id = $1 and starts_with(m.storage_key, $4)))
       )
       and (
         $3::text is null
         or (created_at, asset_id) < (split_part($3,'~',2)::timestamptz, split_part($3,'~',1)::uuid)
       )
     order by created_at desc, asset_id desc
     limit $2`,
    [userId, limit, afterAssetId, config.deployment() + "/"],
  );

  return rows.map((row) => pageRow(mapFavoriteRow(row), row.boundary));
}

/** Return only favorites belonging to the requested board. */
export async function listIdsForUser(userId: string, ids: string[]): Promise<string[]> {
  const rows = await query<{ asset_id: string }>(
    `select asset_id from favorite_assets where user_id = $1 and asset_id=any($2::uuid[])
       and exists (
         select 1 from media_assets m where m.id = favorite_assets.asset_id and m.completed_at is not null
           and (m.owner_user_id is null or (m.owner_user_id = $1 and starts_with(m.storage_key, $3)))
       )`,
    [userId, ids, config.deployment() + "/"],
  );

  return rows.map((row) => row.asset_id);
}
