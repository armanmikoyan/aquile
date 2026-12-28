import { randomUUID } from "node:crypto";
import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { connectInfra, disconnectInfra } from "@/infra";
import { config } from "@/infra/config";
import { query } from "@/infra/database";
import { logger } from "@/infra/logger";
import * as storage from "@/infra/storage";
import { STORAGE_BUCKETS } from "@/infra/storage/constants";
import { ASSET_IDS, SEED_ASSETS, SITE_ENTRIES } from "@aquile/site-content";

const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const publicDir = resolve(repoRoot, "apps/lab/public");

const DEMO_LIBRARY = [
  { assetId: ASSET_IDS.extraTimeVideo, daysAgo: 0, hoursAgo: 1, origin: "generated" },
  { assetId: ASSET_IDS.orangeRoomPoster, daysAgo: 0, hoursAgo: 3, origin: "uploaded" },
  { assetId: ASSET_IDS.alpineSunrise, daysAgo: 0, hoursAgo: 5, origin: "generated" },
  { assetId: ASSET_IDS.horseRiderVideo, daysAgo: 0, hoursAgo: 7, origin: "uploaded" },
  { assetId: ASSET_IDS.tigerCityRun, daysAgo: 1, hoursAgo: 2, origin: "generated" },
  { assetId: ASSET_IDS.extraTimePoster, daysAgo: 1, hoursAgo: 5, origin: "uploaded" },
  { assetId: ASSET_IDS.orangeRoomVideo, daysAgo: 1, hoursAgo: 8, origin: "generated" },
  { assetId: ASSET_IDS.astronautOrbit, daysAgo: 1, hoursAgo: 11, origin: "uploaded" },
  { assetId: ASSET_IDS.horseRiderPoster, daysAgo: 2, hoursAgo: 3, origin: "generated" },
  { assetId: ASSET_IDS.extraTimeWall, daysAgo: 2, hoursAgo: 6, origin: "uploaded" },
  { assetId: ASSET_IDS.tigerCityRun, daysAgo: 2, hoursAgo: 9, origin: "generated" },
  { assetId: ASSET_IDS.orangeRoomWall, daysAgo: 2, hoursAgo: 12, origin: "uploaded" },
  { assetId: ASSET_IDS.horseRiderWall, daysAgo: 4, hoursAgo: 4, origin: "generated" },
  { assetId: ASSET_IDS.orangeRoomPoster, daysAgo: 4, hoursAgo: 7, origin: "uploaded" },
  { assetId: ASSET_IDS.alpineSunrise, daysAgo: 4, hoursAgo: 10, origin: "generated" },
  { assetId: ASSET_IDS.extraTimeVideo, daysAgo: 4, hoursAgo: 13, origin: "uploaded" },
] as const;

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function seedAssets(): Promise<void> {
  for (const asset of SEED_ASSETS) {
    const absolutePath = resolve(publicDir, asset.localPath);
    let sizeBytes: number;

    if (await fileExists(absolutePath)) {
      const body = await readFile(absolutePath);
      sizeBytes = body.length;
      await storage.putObject({
        bucket: STORAGE_BUCKETS.static,
        key: asset.storageKey,
        body,
        contentType: asset.contentType,
      });
      logger.info({ key: asset.storageKey, bytes: sizeBytes }, "Uploaded static asset");
    } else {
      const existing = await storage.headObject({ bucket: STORAGE_BUCKETS.static, key: asset.storageKey });

      if (!existing) {
        throw new Error(`Missing both local file (${asset.localPath}) and R2 object (${asset.storageKey}).`);
      }

      sizeBytes = existing.contentLength;
      logger.info({ key: asset.storageKey, bytes: sizeBytes }, "Reused existing static asset in R2");
    }

    await query(
      `insert into media_assets (
         id, owner_user_id, kind, origin, content_type, size_bytes, storage_key,
         width, height, duration_ms, aspect_ratio, completed_at
       )
       values ($1, null, $2, 'generated', $3, $4, $5, $6, $7, $8, $9, now())
       on conflict (id) do update set
         kind = excluded.kind,
         origin = excluded.origin,
         content_type = excluded.content_type,
         size_bytes = excluded.size_bytes,
         storage_key = excluded.storage_key,
         width = excluded.width,
         height = excluded.height,
         duration_ms = excluded.duration_ms,
         aspect_ratio = excluded.aspect_ratio,
         completed_at = coalesce(media_assets.completed_at, now())`,
      [
        asset.id,
        asset.kind,
        asset.contentType,
        sizeBytes,
        asset.storageKey,
        asset.width,
        asset.height,
        asset.durationMs,
        asset.aspectRatio,
      ],
    );
  }
}

/**
 * A demo library for local accounts: the same files across several upload
 * days, so the assets grid can show day grouping. Never runs in production,
 * and skips an object it already seeded.
 */
async function seedDemoLibrary(): Promise<void> {
  if (config.isProduction()) return;

  const users = await query<{ id: string }>("select id from users");

  if (users.length === 0) return;

  const assetsById = new Map(SEED_ASSETS.map((asset) => [asset.id, asset]));

  for (const user of users) {
    for (const [index, demo] of DEMO_LIBRARY.entries()) {
      const source = assetsById.get(demo.assetId);
      if (!source) continue;

      const key = `${user.id}/demo-${String(index + 1).padStart(2, "0")}`;
      const object = await storage.getObject({ bucket: STORAGE_BUCKETS.static, key: source.storageKey });

      if (!object) {
        logger.warn({ key: source.storageKey }, "Demo library source missing from R2");
        continue;
      }

      const existing = await query<{ id: string }>(
        "select id from media_assets where owner_user_id = $1 and storage_key = $2",
        [user.id, key],
      );

      if (existing.length > 0) {
        await query(
          `update media_assets
           set origin = $2,
               kind = $3,
               content_type = $4,
               size_bytes = $5,
               width = $6,
               height = $7,
               duration_ms = $8,
               aspect_ratio = $9
           where id = $1`,
          [
            existing[0].id,
            demo.origin,
            source.kind,
            source.contentType,
            object.body.length,
            source.width,
            source.height,
            source.durationMs,
            source.aspectRatio,
          ],
        );
        continue;
      }

      await storage.putObject({
        bucket: STORAGE_BUCKETS.media,
        key,
        body: Buffer.from(object.body),
        contentType: source.contentType,
      });

      await query(
        `insert into media_assets (
           id, owner_user_id, kind, origin, content_type, size_bytes, storage_key,
           width, height, duration_ms, aspect_ratio, completed_at, created_at
         )
         values (
           $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
           now() - make_interval(days => $12, hours => $13),
           now() - make_interval(days => $12, hours => $13)
         )`,
        [
          randomUUID(),
          user.id,
          source.kind,
          demo.origin,
          source.contentType,
          object.body.length,
          key,
          source.width,
          source.height,
          source.durationMs,
          source.aspectRatio,
          demo.daysAgo,
          demo.hoursAgo,
        ],
      );
    }
  }

  logger.info({ users: users.length, assets: DEMO_LIBRARY.length }, "Seeded demo library.");
}

async function seedSiteEntries(): Promise<void> {
  const keys = Object.keys(SITE_ENTRIES);

  for (const [key, entry] of Object.entries(SITE_ENTRIES)) {
    await query(
      `insert into site_entries (key, data, updated_at)
       values ($1, $2::jsonb, now())
       on conflict (key) do update set
         data = excluded.data,
         updated_at = now()`,
      [key, JSON.stringify(entry)],
    );
  }

  logger.info({ keys }, `Seeded ${keys.length} site entries.`);
}

async function seed(): Promise<void> {
  await connectInfra();

  try {
    await seedAssets();
    await seedDemoLibrary();
    await seedSiteEntries();
    logger.info("Seed complete.");
  } finally {
    await disconnectInfra();
  }
}

try {
  await seed();
} catch (error) {
  logger.error({ err: error }, "Seed failed");
  process.exitCode = 1;
}
