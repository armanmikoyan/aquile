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
import type { AspectRatio, MediaKind } from "@/modules/media";

interface SeedAsset {
  id: string;
  localPath: string;
  storageKey: string;
  kind: MediaKind;
  contentType: string;
  width: number;
  height: number;
  durationMs: number | null;
  aspectRatio: AspectRatio;
}

const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const publicDir = resolve(repoRoot, "apps/lab/public");

const ASSET_IDS = {
  freediver: "10000000-0000-4000-8000-000000000001",
  marcoValdez: "10000000-0000-4000-8000-000000000002",
  shibuya: "10000000-0000-4000-8000-000000000003",
  extraTimeVideo: "10000000-0000-4000-8000-000000000011",
  extraTimeWall: "10000000-0000-4000-8000-000000000012",
  extraTimePoster: "10000000-0000-4000-8000-000000000013",
  orangeRoomVideo: "10000000-0000-4000-8000-000000000021",
  orangeRoomWall: "10000000-0000-4000-8000-000000000022",
  orangeRoomPoster: "10000000-0000-4000-8000-000000000023",
  horseRiderVideo: "10000000-0000-4000-8000-000000000031",
  horseRiderWall: "10000000-0000-4000-8000-000000000032",
  horseRiderPoster: "10000000-0000-4000-8000-000000000033",
  coldDropVideo: "10000000-0000-4000-8000-000000000041",
  coldDropWall: "10000000-0000-4000-8000-000000000042",
  coldDropPoster: "10000000-0000-4000-8000-000000000043",
  sunsetRiderVideo: "10000000-0000-4000-8000-000000000051",
  sunsetRiderWall: "10000000-0000-4000-8000-000000000052",
  sunsetRiderPoster: "10000000-0000-4000-8000-000000000053",
  cashOutVideo: "10000000-0000-4000-8000-000000000061",
  cashOutWall: "10000000-0000-4000-8000-000000000062",
  cashOutPoster: "10000000-0000-4000-8000-000000000063",
  nightDriveVideo: "10000000-0000-4000-8000-000000000071",
  nightDriveWall: "10000000-0000-4000-8000-000000000072",
  nightDrivePoster: "10000000-0000-4000-8000-000000000073",
  sandDriftVideo: "10000000-0000-4000-8000-000000000081",
  sandDriftWall: "10000000-0000-4000-8000-000000000082",
  sandDriftPoster: "10000000-0000-4000-8000-000000000083",
  seaDogVideo: "10000000-0000-4000-8000-000000000091",
  seaDogWall: "10000000-0000-4000-8000-000000000092",
  seaDogPoster: "10000000-0000-4000-8000-000000000093",
  heliDropVideo: "10000000-0000-4000-8000-000000000101",
  heliDropWall: "10000000-0000-4000-8000-000000000102",
  heliDropPoster: "10000000-0000-4000-8000-000000000103",
  crosswalkVideo: "10000000-0000-4000-8000-000000000111",
  crosswalkWall: "10000000-0000-4000-8000-000000000112",
  crosswalkPoster: "10000000-0000-4000-8000-000000000113",
  coldCokeVideo: "10000000-0000-4000-8000-000000000121",
  coldCokeWall: "10000000-0000-4000-8000-000000000122",
  coldCokePoster: "10000000-0000-4000-8000-000000000123",
  safariSelfieVideo: "10000000-0000-4000-8000-000000000131",
  safariSelfieWall: "10000000-0000-4000-8000-000000000132",
  safariSelfiePoster: "10000000-0000-4000-8000-000000000133",
  nightCapVideo: "10000000-0000-4000-8000-000000000141",
  nightCapWall: "10000000-0000-4000-8000-000000000142",
  nightCapPoster: "10000000-0000-4000-8000-000000000143",
  castleDuelVideo: "10000000-0000-4000-8000-000000000151",
  castleDuelWall: "10000000-0000-4000-8000-000000000152",
  castleDuelPoster: "10000000-0000-4000-8000-000000000153",
  bridgeClashVideo: "10000000-0000-4000-8000-000000000161",
  bridgeClashWall: "10000000-0000-4000-8000-000000000162",
  bridgeClashPoster: "10000000-0000-4000-8000-000000000163",
  jetSetVideo: "10000000-0000-4000-8000-000000000171",
  jetSetWall: "10000000-0000-4000-8000-000000000172",
  jetSetPoster: "10000000-0000-4000-8000-000000000173",
  astronautOrbit: "10000000-0000-4000-8000-000000000181",
  alpineSunrise: "10000000-0000-4000-8000-000000000182",
  nuclearSelfie: "10000000-0000-4000-8000-000000000183",
  astronautRingedPlanet: "10000000-0000-4000-8000-000000000191",
  tigerCityRun: "10000000-0000-4000-8000-000000000044",
  gourmetBurger: "10000000-0000-4000-8000-000000000045",
  neonBloom: "10000000-0000-4000-8000-000000000195",
} as const;

const SEED_ASSETS: SeedAsset[] = [
  {
    id: ASSET_IDS.freediver,
    localPath: "images/freediver.png",
    storageKey: "site/images/freediver.png",
    kind: "image",
    contentType: "image/png",
    width: 2480,
    height: 3312,
    durationMs: null,
    aspectRatio: "3:4",
  },
  {
    id: ASSET_IDS.marcoValdez,
    localPath: "images/marco-valdez.png",
    storageKey: "site/images/marco-valdez.png",
    kind: "image",
    contentType: "image/png",
    width: 1744,
    height: 2336,
    durationMs: null,
    aspectRatio: "3:4",
  },
  {
    id: ASSET_IDS.shibuya,
    localPath: "images/shibuya.png",
    storageKey: "site/images/shibuya.png",
    kind: "image",
    contentType: "image/png",
    width: 1744,
    height: 2336,
    durationMs: null,
    aspectRatio: "3:4",
  },
  {
    id: ASSET_IDS.astronautOrbit,
    localPath: "images/astronaut-orbit.webp",
    storageKey: "site/images/astronaut-orbit.webp",
    kind: "image",
    contentType: "image/webp",
    width: 1664,
    height: 2496,
    durationMs: null,
    aspectRatio: "2:3",
  },
  {
    id: ASSET_IDS.alpineSunrise,
    localPath: "images/alpine-sunrise.webp",
    storageKey: "site/images/alpine-sunrise.webp",
    kind: "image",
    contentType: "image/webp",
    width: 1254,
    height: 1254,
    durationMs: null,
    aspectRatio: "1:1",
  },
  {
    id: ASSET_IDS.nuclearSelfie,
    localPath: "images/nuclear-selfie.webp",
    storageKey: "site/images/nuclear-selfie.webp",
    kind: "image",
    contentType: "image/webp",
    width: 1664,
    height: 2496,
    durationMs: null,
    aspectRatio: "2:3",
  },
  {
    id: ASSET_IDS.astronautRingedPlanet,
    localPath: "images/astronaut-ringed-planet.webp",
    storageKey: "site/images/astronaut-ringed-planet.webp",
    kind: "image",
    contentType: "image/webp",
    width: 1672,
    height: 941,
    durationMs: null,
    aspectRatio: "16:9",
  },
  {
    id: ASSET_IDS.tigerCityRun,
    localPath: "images/tiger-city-run.webp",
    storageKey: "site/images/tiger-city-run.webp",
    kind: "image",
    contentType: "image/webp",
    width: 1500,
    height: 999,
    durationMs: null,
    aspectRatio: "4:3",
  },
  {
    id: ASSET_IDS.gourmetBurger,
    localPath: "images/gourmet-burger.webp",
    storageKey: "site/images/gourmet-burger.webp",
    kind: "image",
    contentType: "image/webp",
    width: 1500,
    height: 1875,
    durationMs: null,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.neonBloom,
    localPath: "images/neon-bloom.webp",
    storageKey: "site/images/neon-bloom.webp",
    kind: "image",
    contentType: "image/webp",
    width: 1536,
    height: 2752,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.extraTimeVideo,
    localPath: "videos/extra-time/preview.mp4",
    storageKey: "site/videos/extra-time/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 1080,
    height: 1920,
    durationMs: 15_000,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.extraTimeWall,
    localPath: "videos/extra-time/preview-wall.mp4",
    storageKey: "site/videos/extra-time/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 900,
    durationMs: 15_000,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.extraTimePoster,
    localPath: "videos/extra-time/poster.jpg",
    storageKey: "site/videos/extra-time/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 1080,
    height: 1920,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.orangeRoomVideo,
    localPath: "videos/orange-room/preview.mp4",
    storageKey: "site/videos/orange-room/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 1080,
    height: 1920,
    durationMs: 30_000,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.orangeRoomWall,
    localPath: "videos/orange-room/preview-wall.mp4",
    storageKey: "site/videos/orange-room/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 900,
    durationMs: 30_000,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.orangeRoomPoster,
    localPath: "videos/orange-room/poster.jpg",
    storageKey: "site/videos/orange-room/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 1080,
    height: 1920,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.horseRiderVideo,
    localPath: "videos/horse-rider/preview.mp4",
    storageKey: "site/videos/horse-rider/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 1280,
    height: 720,
    durationMs: 17_000,
    aspectRatio: "16:9",
  },
  {
    id: ASSET_IDS.horseRiderWall,
    localPath: "videos/horse-rider/preview-wall.mp4",
    storageKey: "site/videos/horse-rider/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 576,
    height: 720,
    durationMs: 17_000,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.horseRiderPoster,
    localPath: "videos/horse-rider/poster.jpg",
    storageKey: "site/videos/horse-rider/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 1280,
    height: 720,
    durationMs: null,
    aspectRatio: "16:9",
  },
  {
    id: ASSET_IDS.coldDropVideo,
    localPath: "videos/cold-drop/preview.mp4",
    storageKey: "site/videos/cold-drop/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 1280,
    height: 720,
    durationMs: 8_057,
    aspectRatio: "16:9",
  },
  {
    id: ASSET_IDS.coldDropWall,
    localPath: "videos/cold-drop/preview-wall.mp4",
    storageKey: "site/videos/cold-drop/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 576,
    height: 720,
    durationMs: 8_057,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.coldDropPoster,
    localPath: "videos/cold-drop/poster.jpg",
    storageKey: "site/videos/cold-drop/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 1280,
    height: 720,
    durationMs: null,
    aspectRatio: "16:9",
  },
  {
    id: ASSET_IDS.sunsetRiderVideo,
    localPath: "videos/sunset-rider/preview.mp4",
    storageKey: "site/videos/sunset-rider/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 1280,
    height: 720,
    durationMs: 8_057,
    aspectRatio: "16:9",
  },
  {
    id: ASSET_IDS.sunsetRiderWall,
    localPath: "videos/sunset-rider/preview-wall.mp4",
    storageKey: "site/videos/sunset-rider/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 576,
    height: 720,
    durationMs: 8_057,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.sunsetRiderPoster,
    localPath: "videos/sunset-rider/poster.jpg",
    storageKey: "site/videos/sunset-rider/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 1280,
    height: 720,
    durationMs: null,
    aspectRatio: "16:9",
  },
  {
    id: ASSET_IDS.cashOutVideo,
    localPath: "videos/cash-out/preview.mp4",
    storageKey: "site/videos/cash-out/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 1280,
    durationMs: 14_708,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.cashOutWall,
    localPath: "videos/cash-out/preview-wall.mp4",
    storageKey: "site/videos/cash-out/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 900,
    durationMs: 14_708,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.cashOutPoster,
    localPath: "videos/cash-out/poster.jpg",
    storageKey: "site/videos/cash-out/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 720,
    height: 1280,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.nightDriveVideo,
    localPath: "videos/night-drive/preview.mp4",
    storageKey: "site/videos/night-drive/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 1080,
    height: 1920,
    durationMs: 23_042,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.nightDriveWall,
    localPath: "videos/night-drive/preview-wall.mp4",
    storageKey: "site/videos/night-drive/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 900,
    durationMs: 23_042,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.nightDrivePoster,
    localPath: "videos/night-drive/poster.jpg",
    storageKey: "site/videos/night-drive/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 1080,
    height: 1920,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.sandDriftVideo,
    localPath: "videos/sand-drift/preview.mp4",
    storageKey: "site/videos/sand-drift/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 1280,
    durationMs: 10_042,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.sandDriftWall,
    localPath: "videos/sand-drift/preview-wall.mp4",
    storageKey: "site/videos/sand-drift/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 900,
    durationMs: 10_042,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.sandDriftPoster,
    localPath: "videos/sand-drift/poster.jpg",
    storageKey: "site/videos/sand-drift/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 720,
    height: 1280,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.seaDogVideo,
    localPath: "videos/sea-dog/preview.mp4",
    storageKey: "site/videos/sea-dog/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 600,
    height: 1066,
    durationMs: 12_042,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.seaDogWall,
    localPath: "videos/sea-dog/preview-wall.mp4",
    storageKey: "site/videos/sea-dog/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 600,
    height: 750,
    durationMs: 12_042,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.seaDogPoster,
    localPath: "videos/sea-dog/poster.jpg",
    storageKey: "site/videos/sea-dog/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 600,
    height: 1066,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.heliDropVideo,
    localPath: "videos/heli-drop/preview.mp4",
    storageKey: "site/videos/heli-drop/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 600,
    height: 1066,
    durationMs: 12_715,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.heliDropWall,
    localPath: "videos/heli-drop/preview-wall.mp4",
    storageKey: "site/videos/heli-drop/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 600,
    height: 750,
    durationMs: 12_715,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.heliDropPoster,
    localPath: "videos/heli-drop/poster.jpg",
    storageKey: "site/videos/heli-drop/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 600,
    height: 1066,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.crosswalkVideo,
    localPath: "videos/crosswalk/preview.mp4",
    storageKey: "site/videos/crosswalk/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 1080,
    height: 1920,
    durationMs: 11_042,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.crosswalkWall,
    localPath: "videos/crosswalk/preview-wall.mp4",
    storageKey: "site/videos/crosswalk/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 900,
    durationMs: 11_042,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.crosswalkPoster,
    localPath: "videos/crosswalk/poster.jpg",
    storageKey: "site/videos/crosswalk/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 1080,
    height: 1920,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.coldCokeVideo,
    localPath: "videos/cold-coke/preview.mp4",
    storageKey: "site/videos/cold-coke/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 600,
    height: 1066,
    durationMs: 9_042,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.coldCokeWall,
    localPath: "videos/cold-coke/preview-wall.mp4",
    storageKey: "site/videos/cold-coke/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 600,
    height: 750,
    durationMs: 9_042,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.coldCokePoster,
    localPath: "videos/cold-coke/poster.jpg",
    storageKey: "site/videos/cold-coke/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 600,
    height: 1066,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.safariSelfieVideo,
    localPath: "videos/safari-selfie/preview.mp4",
    storageKey: "site/videos/safari-selfie/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 600,
    height: 1066,
    durationMs: 16_042,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.safariSelfieWall,
    localPath: "videos/safari-selfie/preview-wall.mp4",
    storageKey: "site/videos/safari-selfie/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 600,
    height: 750,
    durationMs: 16_042,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.safariSelfiePoster,
    localPath: "videos/safari-selfie/poster.jpg",
    storageKey: "site/videos/safari-selfie/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 600,
    height: 1066,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.nightCapVideo,
    localPath: "videos/night-cap/preview.mp4",
    storageKey: "site/videos/night-cap/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 1280,
    durationMs: 13_042,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.nightCapWall,
    localPath: "videos/night-cap/preview-wall.mp4",
    storageKey: "site/videos/night-cap/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 900,
    durationMs: 13_042,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.nightCapPoster,
    localPath: "videos/night-cap/poster.jpg",
    storageKey: "site/videos/night-cap/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 720,
    height: 1280,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.castleDuelVideo,
    localPath: "videos/castle-duel/preview.mp4",
    storageKey: "site/videos/castle-duel/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 1280,
    durationMs: 12_042,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.castleDuelWall,
    localPath: "videos/castle-duel/preview-wall.mp4",
    storageKey: "site/videos/castle-duel/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 720,
    height: 900,
    durationMs: 12_042,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.castleDuelPoster,
    localPath: "videos/castle-duel/poster.jpg",
    storageKey: "site/videos/castle-duel/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 720,
    height: 1280,
    durationMs: null,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.bridgeClashVideo,
    localPath: "videos/bridge-clash/preview.mp4",
    storageKey: "site/videos/bridge-clash/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 1280,
    height: 720,
    durationMs: 21_042,
    aspectRatio: "16:9",
  },
  {
    id: ASSET_IDS.bridgeClashWall,
    localPath: "videos/bridge-clash/preview-wall.mp4",
    storageKey: "site/videos/bridge-clash/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 576,
    height: 720,
    durationMs: 21_042,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.bridgeClashPoster,
    localPath: "videos/bridge-clash/poster.jpg",
    storageKey: "site/videos/bridge-clash/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 1280,
    height: 720,
    durationMs: null,
    aspectRatio: "16:9",
  },
  {
    id: ASSET_IDS.jetSetVideo,
    localPath: "videos/jet-set/preview.mp4",
    storageKey: "site/videos/jet-set/preview.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 600,
    height: 1066,
    durationMs: 7_042,
    aspectRatio: "9:16",
  },
  {
    id: ASSET_IDS.jetSetWall,
    localPath: "videos/jet-set/preview-wall.mp4",
    storageKey: "site/videos/jet-set/preview-wall.mp4",
    kind: "video",
    contentType: "video/mp4",
    width: 600,
    height: 750,
    durationMs: 7_042,
    aspectRatio: "4:5",
  },
  {
    id: ASSET_IDS.jetSetPoster,
    localPath: "videos/jet-set/poster.jpg",
    storageKey: "site/videos/jet-set/poster.jpg",
    kind: "image",
    contentType: "image/jpeg",
    width: 600,
    height: 1066,
    durationMs: null,
    aspectRatio: "9:16",
  },
];

const DEMO_LIBRARY = [
  { assetId: ASSET_IDS.extraTimeVideo, daysAgo: 0, hoursAgo: 1, origin: "generated" },
  { assetId: ASSET_IDS.orangeRoomPoster, daysAgo: 0, hoursAgo: 3, origin: "uploaded" },
  { assetId: ASSET_IDS.freediver, daysAgo: 0, hoursAgo: 5, origin: "generated" },
  { assetId: ASSET_IDS.horseRiderVideo, daysAgo: 0, hoursAgo: 7, origin: "uploaded" },
  { assetId: ASSET_IDS.shibuya, daysAgo: 1, hoursAgo: 2, origin: "generated" },
  { assetId: ASSET_IDS.extraTimePoster, daysAgo: 1, hoursAgo: 5, origin: "uploaded" },
  { assetId: ASSET_IDS.orangeRoomVideo, daysAgo: 1, hoursAgo: 8, origin: "generated" },
  { assetId: ASSET_IDS.marcoValdez, daysAgo: 1, hoursAgo: 11, origin: "uploaded" },
  { assetId: ASSET_IDS.horseRiderPoster, daysAgo: 2, hoursAgo: 3, origin: "generated" },
  { assetId: ASSET_IDS.extraTimeWall, daysAgo: 2, hoursAgo: 6, origin: "uploaded" },
  { assetId: ASSET_IDS.shibuya, daysAgo: 2, hoursAgo: 9, origin: "generated" },
  { assetId: ASSET_IDS.orangeRoomWall, daysAgo: 2, hoursAgo: 12, origin: "uploaded" },
  { assetId: ASSET_IDS.horseRiderWall, daysAgo: 4, hoursAgo: 4, origin: "generated" },
  { assetId: ASSET_IDS.orangeRoomPoster, daysAgo: 4, hoursAgo: 7, origin: "uploaded" },
  { assetId: ASSET_IDS.freediver, daysAgo: 4, hoursAgo: 10, origin: "generated" },
  { assetId: ASSET_IDS.extraTimeVideo, daysAgo: 4, hoursAgo: 13, origin: "uploaded" },
] as const;

const SHOWCASE_ITEMS = {
  extraTime: {
    id: "extra-time",
    title: "Extra Time",
    prompt:
      "Footballer in black tie and dress shirt striking a ball under stadium floodlights, night match, shallow depth of field",
    kind: "video",
    category: "Fashion",
    model: "Aquile Motion 2",
    cost: 0.51,
    duration: "0:15",
    createdAt: "12 min ago",
    assetId: ASSET_IDS.extraTimeVideo,
    wallAssetId: ASSET_IDS.extraTimeWall,
    posterAssetId: ASSET_IDS.extraTimePoster,
  },
  orangeRoom: {
    id: "orange-room",
    title: "Orange Room",
    prompt:
      "Two men in tailored black and cream suits circling a suspended studio microphone against a tangerine backdrop, slow orbit",
    kind: "video",
    category: "Fashion",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:30",
    createdAt: "18 min ago",
    assetId: ASSET_IDS.orangeRoomVideo,
    wallAssetId: ASSET_IDS.orangeRoomWall,
    posterAssetId: ASSET_IDS.orangeRoomPoster,
  },
  ashfield: {
    id: "ashfield",
    title: "Ashfield",
    prompt:
      "Armored knight on a white horse riding through a burning battlefield, embers and smoke, anamorphic cinematic",
    kind: "video",
    category: "Cinematic",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:17",
    createdAt: "1 hr ago",
    assetId: ASSET_IDS.horseRiderVideo,
    wallAssetId: ASSET_IDS.horseRiderWall,
    posterAssetId: ASSET_IDS.horseRiderPoster,
  },
  coldDrop: {
    id: "cold-drop",
    title: "Cold Drop",
    prompt:
      "First-person leap from a plane over a burning snowbound village, smoke plumes and embers, anamorphic cinematic",
    kind: "video",
    category: "Cinematic",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:08",
    createdAt: "1 hr ago",
    assetId: ASSET_IDS.coldDropVideo,
    wallAssetId: ASSET_IDS.coldDropWall,
    posterAssetId: ASSET_IDS.coldDropPoster,
  },
  sunsetRider: {
    id: "sunset-rider",
    title: "Sunset Rider",
    prompt:
      "Motorcyclist silhouetted against a burning sunset on a rooftop, city skyline, wide anamorphic tracking shot",
    kind: "video",
    category: "City",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:08",
    createdAt: "30 min ago",
    assetId: ASSET_IDS.sunsetRiderVideo,
    wallAssetId: ASSET_IDS.sunsetRiderWall,
    posterAssetId: ASSET_IDS.sunsetRiderPoster,
  },
  cashOut: {
    id: "cash-out",
    title: "Cash Out",
    prompt:
      "Purple-haired man in a sequined jacket holding stacks of cash in a dim bedroom, fisheye portrait, flash photography",
    kind: "video",
    category: "Portrait",
    model: "Aquile Motion 2",
    cost: 0.51,
    duration: "0:15",
    createdAt: "22 min ago",
    assetId: ASSET_IDS.cashOutVideo,
    wallAssetId: ASSET_IDS.cashOutWall,
    posterAssetId: ASSET_IDS.cashOutPoster,
  },
  nightDrive: {
    id: "night-drive",
    title: "Night Drive",
    prompt:
      "Selfie view of a man in a white tank top driving a convertible through a neon city at night, palm trees, glossy streets",
    kind: "video",
    category: "City",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:23",
    createdAt: "14 min ago",
    assetId: ASSET_IDS.nightDriveVideo,
    wallAssetId: ASSET_IDS.nightDriveWall,
    posterAssetId: ASSET_IDS.nightDrivePoster,
  },
  sandDrift: {
    id: "sand-drift",
    title: "Sand Drift",
    prompt: "POV hands reaching toward a black SUV drifting across a palm-lined sand beach, dust kicking up, wide lens",
    kind: "video",
    category: "Nature",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:10",
    createdAt: "8 min ago",
    assetId: ASSET_IDS.sandDriftVideo,
    wallAssetId: ASSET_IDS.sandDriftWall,
    posterAssetId: ASSET_IDS.sandDriftPoster,
  },
  seaDog: {
    id: "sea-dog",
    title: "Sea Dog",
    prompt:
      "Man in a pirate hat and vintage coat with ski goggles holding a wet dog in matching goggles on a boat, overcast sea",
    kind: "video",
    category: "Portrait",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:12",
    createdAt: "6 min ago",
    assetId: ASSET_IDS.seaDogVideo,
    wallAssetId: ASSET_IDS.seaDogWall,
    posterAssetId: ASSET_IDS.seaDogPoster,
  },
  heliDrop: {
    id: "heli-drop",
    title: "Heli Drop",
    prompt:
      "Woman in white fur reaching toward the camera with a helicopter hovering over snowy mountain peaks at sunset",
    kind: "video",
    category: "Cinematic",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:13",
    createdAt: "4 min ago",
    assetId: ASSET_IDS.heliDropVideo,
    wallAssetId: ASSET_IDS.heliDropWall,
    posterAssetId: ASSET_IDS.heliDropPoster,
  },
  crosswalk: {
    id: "crosswalk",
    title: "Crosswalk",
    prompt:
      "Person with dreadlocks crossing a city street at golden hour, warm light on tall buildings, low tracking shot",
    kind: "video",
    category: "City",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:11",
    createdAt: "5 min ago",
    assetId: ASSET_IDS.crosswalkVideo,
    wallAssetId: ASSET_IDS.crosswalkWall,
    posterAssetId: ASSET_IDS.crosswalkPoster,
  },
  coldCoke: {
    id: "cold-coke",
    title: "Cold Coke",
    prompt:
      "Sweating can of Diet Coke floating toward the lens, woman walking a cobblestone street behind, shallow focus",
    kind: "video",
    category: "Fashion",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:09",
    createdAt: "3 min ago",
    assetId: ASSET_IDS.coldCokeVideo,
    wallAssetId: ASSET_IDS.coldCokeWall,
    posterAssetId: ASSET_IDS.coldCokePoster,
  },
  safariSelfie: {
    id: "safari-selfie",
    title: "Safari Selfie",
    prompt: "Man in a field jacket with two lion cubs perched on his shoulders, golden savanna light, selfie framing",
    kind: "video",
    category: "Nature",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:16",
    createdAt: "1 min ago",
    assetId: ASSET_IDS.safariSelfieVideo,
    wallAssetId: ASSET_IDS.safariSelfieWall,
    posterAssetId: ASSET_IDS.safariSelfiePoster,
  },
  nightCap: {
    id: "night-cap",
    title: "Night Cap",
    prompt: "Man sitting on the roof of a black G-Wagon at night holding a bottle, headlights flaring, urban underpass",
    kind: "video",
    category: "City",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:13",
    createdAt: "6 min ago",
    assetId: ASSET_IDS.nightCapVideo,
    wallAssetId: ASSET_IDS.nightCapWall,
    posterAssetId: ASSET_IDS.nightCapPoster,
  },
  castleDuel: {
    id: "castle-duel",
    title: "Castle Duel",
    prompt:
      "Two men in streetwear sparring in a stone castle courtyard, blue hair, overcast light, low handheld camera",
    kind: "video",
    category: "Fashion",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:12",
    createdAt: "4 min ago",
    assetId: ASSET_IDS.castleDuelVideo,
    wallAssetId: ASSET_IDS.castleDuelWall,
    posterAssetId: ASSET_IDS.castleDuelPoster,
  },
  bridgeClash: {
    id: "bridge-clash",
    title: "Bridge Clash",
    prompt:
      "Two sorcerers charging across a rain-slick stone bridge, purple and gold energy in their hands, floating towers beyond",
    kind: "video",
    category: "Cinematic",
    model: "Aquile Motion Pro",
    cost: 0.62,
    duration: "0:21",
    createdAt: "2 min ago",
    assetId: ASSET_IDS.bridgeClashVideo,
    wallAssetId: ASSET_IDS.bridgeClashWall,
    posterAssetId: ASSET_IDS.bridgeClashPoster,
  },
  jetSet: {
    id: "jet-set",
    title: "Jet Set",
    prompt:
      "Woman in an oversized cream coat with a long train boarding a private jet, flight attendant waiting on the stairs",
    kind: "video",
    category: "Fashion",
    model: "Aquile Motion Turbo",
    cost: 0.34,
    duration: "0:07",
    createdAt: "just now",
    assetId: ASSET_IDS.jetSetVideo,
    wallAssetId: ASSET_IDS.jetSetWall,
    posterAssetId: ASSET_IDS.jetSetPoster,
  },
  extraTimeStill: {
    id: "extra-time-still",
    title: "Extra Time, Frame 12",
    prompt:
      "Footballer in black tie and dress shirt striking a ball under stadium floodlights, night match, shallow depth of field",
    kind: "image",
    category: "Fashion",
    model: "Aquile Image 2",
    cost: 0.07,
    createdAt: "26 min ago",
    assetId: ASSET_IDS.extraTimePoster,
  },
  orangeRoomStill: {
    id: "orange-room-still",
    title: "Orange Room, Frame 04",
    prompt:
      "Two men in tailored black and cream suits circling a suspended studio microphone against a tangerine backdrop",
    kind: "image",
    category: "Fashion",
    model: "Aquile Image Pro",
    cost: 0.12,
    createdAt: "33 min ago",
    assetId: ASSET_IDS.orangeRoomPoster,
  },
  ashfieldStill: {
    id: "ashfield-still",
    title: "Ashfield, Frame 08",
    prompt: "Armored knight on a white horse riding through a burning battlefield, embers and smoke",
    kind: "image",
    category: "Cinematic",
    model: "Aquile Image 2",
    cost: 0.07,
    createdAt: "1 hr ago",
    assetId: ASSET_IDS.horseRiderPoster,
  },
  freediver: {
    id: "freediver",
    title: "Soft Object",
    prompt: "Freediver suspended in deep cyan water under shafts of afternoon sunlight, medium format editorial",
    kind: "image",
    category: "Nature",
    model: "Aquile Image 2",
    cost: 0.07,
    createdAt: "44 min ago",
    assetId: ASSET_IDS.freediver,
  },
  shibuya: {
    id: "shibuya",
    title: "Neon Crossing",
    prompt: "Rain-slicked Tokyo crosswalk at dusk, neon signage reflections, 50mm street portrait",
    kind: "image",
    category: "City",
    model: "Aquile Image Pro",
    cost: 0.12,
    createdAt: "51 min ago",
    assetId: ASSET_IDS.shibuya,
  },
  shibuyaStill: {
    id: "shibuya-still",
    title: "Neon Crossing, Frame 02",
    prompt: "Rain-slicked Tokyo crosswalk at dusk, neon signage reflections, 50mm street portrait",
    kind: "image",
    category: "City",
    model: "Aquile Image Pro",
    cost: 0.12,
    createdAt: "58 min ago",
    assetId: ASSET_IDS.shibuya,
  },
  marcoValdez: {
    id: "marco-valdez",
    title: "Marco Valdez",
    prompt: "Studio portrait in warm tungsten key light, sharp tailoring, shallow focus on 85mm lens",
    kind: "image",
    category: "Portrait",
    model: "Aquile Image Pro",
    cost: 0.12,
    createdAt: "2 hr ago",
    assetId: ASSET_IDS.marcoValdez,
  },
  astronautOrbit: {
    id: "astronaut-orbit",
    title: "Orbit Selfie",
    prompt:
      "Astronaut in a matte black suit taking a selfie in orbit, Earth reflected in the visor, hard sci-fi anime realism",
    kind: "image",
    category: "Space",
    model: "Aquile Image Pro",
    cost: 0.12,
    createdAt: "8 min ago",
    assetId: ASSET_IDS.astronautOrbit,
  },
  alpineSunrise: {
    id: "alpine-sunrise",
    title: "First Light",
    prompt: "Hiker on a snowy summit above a sea of clouds at sunrise, burning orange sky, cinematic alpine landscape",
    kind: "image",
    category: "Nature",
    model: "Aquile Image Pro",
    cost: 0.12,
    createdAt: "15 min ago",
    assetId: ASSET_IDS.alpineSunrise,
  },
  nuclearSelfie: {
    id: "nuclear-selfie",
    title: "Last Light",
    prompt:
      "Three friends taking a selfie in a parking lot as a mushroom cloud rises behind them, orange haze, flash photography",
    kind: "image",
    category: "Cinematic",
    model: "Aquile Image 2",
    cost: 0.07,
    createdAt: "22 min ago",
    assetId: ASSET_IDS.nuclearSelfie,
  },
  astronautRingedPlanet: {
    id: "astronaut-ringed-planet",
    title: "Ringed Horizon",
    prompt:
      "Astronaut on a rocky ridge facing a giant ringed planet over a violet valley and a distant spire city, cinematic sci-fi",
    kind: "image",
    category: "Space",
    model: "Aquile Image Pro",
    cost: 0.12,
    createdAt: "3 min ago",
    assetId: ASSET_IDS.astronautRingedPlanet,
  },
  tigerCityRun: {
    id: "tiger-city-run",
    title: "City Run",
    prompt: "Tiger charging down a city crosswalk with motion blur, low wide-angle chase frame",
    kind: "image",
    category: "City",
    model: "Aquile Image Pro",
    cost: 0.12,
    createdAt: "9 min ago",
    assetId: ASSET_IDS.tigerCityRun,
  },
  gourmetBurger: {
    id: "gourmet-burger",
    title: "Gourmet Burger",
    prompt: "Double cheeseburger with melted cheese and a sesame bun on a dark studio backdrop, macro product shot",
    kind: "image",
    category: "Abstract",
    model: "Aquile Image Pro",
    cost: 0.12,
    createdAt: "11 min ago",
    assetId: ASSET_IDS.gourmetBurger,
  },
  neonBloom: {
    id: "neon-bloom",
    title: "Neon Bloom",
    prompt: "Fluorescent flower blooming in darkness, glowing petals, macro abstract",
    kind: "image",
    category: "Abstract",
    model: "Aquile Image Pro",
    cost: 0.12,
    createdAt: "7 min ago",
    assetId: ASSET_IDS.neonBloom,
  },
} as const;

const EXPLORE_VIDEO_ITEMS = [
  SHOWCASE_ITEMS.extraTime,
  SHOWCASE_ITEMS.orangeRoom,
  SHOWCASE_ITEMS.ashfield,
  SHOWCASE_ITEMS.coldDrop,
  SHOWCASE_ITEMS.sunsetRider,
  SHOWCASE_ITEMS.cashOut,
  SHOWCASE_ITEMS.nightDrive,
  SHOWCASE_ITEMS.sandDrift,
  SHOWCASE_ITEMS.seaDog,
  SHOWCASE_ITEMS.heliDrop,
  SHOWCASE_ITEMS.crosswalk,
  SHOWCASE_ITEMS.coldCoke,
  SHOWCASE_ITEMS.safariSelfie,
  SHOWCASE_ITEMS.nightCap,
  SHOWCASE_ITEMS.castleDuel,
  SHOWCASE_ITEMS.bridgeClash,
  SHOWCASE_ITEMS.jetSet,
];

const EXPLORE_IMAGE_ITEMS = [
  SHOWCASE_ITEMS.freediver,
  SHOWCASE_ITEMS.shibuya,
  SHOWCASE_ITEMS.marcoValdez,
  SHOWCASE_ITEMS.extraTimeStill,
  SHOWCASE_ITEMS.orangeRoomStill,
  SHOWCASE_ITEMS.ashfieldStill,
  SHOWCASE_ITEMS.shibuyaStill,
];

/**
 * The board pages hold fourteen frames each: three pages of video, three of
 * image, six mixed for All. Alternate the kinds so every mixed page has both,
 * and give each copy a unique id so infinite scroll keeps appending pages.
 */
const EXPLORE_ITEMS = Array.from({ length: 84 }, (_, index) => {
  const pool = index % 2 === 0 ? EXPLORE_VIDEO_ITEMS : EXPLORE_IMAGE_ITEMS;
  const base = pool[Math.floor(index / 2) % pool.length];

  return { ...base, id: `${base.id}-${String(index + 1).padStart(3, "0")}` };
});

const SITE_ENTRIES: Record<string, unknown> = {
  nav: {
    megaMenus: [
      {
        key: "image",
        label: "Image",
        title: "Images with a point of view",
        description: "Art-direct a frame with references, precise ratios and production-ready detail.",
        href: "/create/image",
        cta: "Open image studio",
        features: [],
        models: [],
        previews: [
          SHOWCASE_ITEMS.astronautRingedPlanet,
          SHOWCASE_ITEMS.tigerCityRun,
          SHOWCASE_ITEMS.neonBloom,
          SHOWCASE_ITEMS.gourmetBurger,
        ],
      },
      {
        key: "video",
        label: "Video",
        title: "Shots that hold up in the edit",
        description: "Generate cinematic motion from an image or a prompt, then keep the good takes.",
        href: "/create/video",
        cta: "Open video studio",
        features: [],
        models: [],
        previews: [
          SHOWCASE_ITEMS.ashfield,
          SHOWCASE_ITEMS.bridgeClash,
          SHOWCASE_ITEMS.coldDrop,
          SHOWCASE_ITEMS.sunsetRider,
        ],
      },
      {
        key: "audio",
        label: "Audio",
        title: "Sound that carries the cut",
        description: "Generate voice, score and effects, then mix them into the scene.",
        href: "/create/audio",
        cta: "Open audio studio",
        features: [],
        models: [],
        previews: [
          SHOWCASE_ITEMS.shibuya,
          SHOWCASE_ITEMS.marcoValdez,
          SHOWCASE_ITEMS.freediver,
          SHOWCASE_ITEMS.orangeRoom,
        ],
      },
    ],
  },
  sidebar: {
    primaryLinks: [
      { label: "Create", href: "/create/video", icon: "film" },
      { label: "Explore", href: "/explore", icon: "compass" },
      { label: "Assets", href: "/assets", icon: "folder-open" },
      { label: "Favorites", href: "/favorites", icon: "heart" },
    ],
    secondaryLinks: [
      { label: "Pricing", href: "/pricing", icon: "pricing" },
      { label: "Help", href: "/help", icon: "circle-help" },
    ],
    accountLinks: [{ label: "Settings", href: "/settings/account", icon: "settings" }],
  },
  footer: {
    groups: [
      {
        title: "Create",
        links: [
          { label: "Video studio", href: "/create/video" },
          { label: "Image studio", href: "/create/image" },
          { label: "Explore", href: "/explore" },
          { label: "Assets", href: "/assets" },
        ],
      },
      {
        title: "Account",
        links: [
          { label: "Pricing", href: "/pricing" },
          { label: "Billing", href: "/settings/billing" },
          { label: "Settings", href: "/settings/account" },
          { label: "Help", href: "/help" },
        ],
      },
    ],
    copy: {
      description: "Images and motion in one studio. No subscription, no seat count, no expiring balance.",
      status: "All systems operational",
      copyright: "© 2026 Wildscape.ai. All frames reserved.",
      terms: "Terms",
      privacy: "Privacy",
      payg: "Pay as you go",
    },
  },
  home: {
    wallColumns: [
      [SHOWCASE_ITEMS.jetSet, SHOWCASE_ITEMS.bridgeClash, SHOWCASE_ITEMS.nightCap],
      [SHOWCASE_ITEMS.castleDuel, SHOWCASE_ITEMS.crosswalk, SHOWCASE_ITEMS.coldCoke],
      [SHOWCASE_ITEMS.safariSelfie, SHOWCASE_ITEMS.heliDrop, SHOWCASE_ITEMS.sandDrift],
      [SHOWCASE_ITEMS.nightDrive, SHOWCASE_ITEMS.seaDog, SHOWCASE_ITEMS.extraTime],
      [SHOWCASE_ITEMS.cashOut, SHOWCASE_ITEMS.orangeRoom, SHOWCASE_ITEMS.sunsetRider],
    ],
    imageItems: [
      SHOWCASE_ITEMS.astronautOrbit,
      SHOWCASE_ITEMS.tigerCityRun,
      SHOWCASE_ITEMS.nuclearSelfie,
      SHOWCASE_ITEMS.shibuya,
      SHOWCASE_ITEMS.freediver,
      SHOWCASE_ITEMS.marcoValdez,
    ],
    videoItems: [
      SHOWCASE_ITEMS.extraTime,
      SHOWCASE_ITEMS.crosswalk,
      SHOWCASE_ITEMS.sunsetRider,
      SHOWCASE_ITEMS.nightDrive,
      SHOWCASE_ITEMS.safariSelfie,
      SHOWCASE_ITEMS.seaDog,
      SHOWCASE_ITEMS.orangeRoom,
      SHOWCASE_ITEMS.nightCap,
      SHOWCASE_ITEMS.jetSet,
    ],
    pricingItems: [
      SHOWCASE_ITEMS.freediver,
      SHOWCASE_ITEMS.extraTime,
      SHOWCASE_ITEMS.shibuya,
      SHOWCASE_ITEMS.orangeRoom,
      SHOWCASE_ITEMS.marcoValdez,
      SHOWCASE_ITEMS.ashfield,
      SHOWCASE_ITEMS.extraTimeStill,
      SHOWCASE_ITEMS.orangeRoom,
      SHOWCASE_ITEMS.ashfieldStill,
      SHOWCASE_ITEMS.extraTime,
      SHOWCASE_ITEMS.orangeRoomStill,
      SHOWCASE_ITEMS.marcoValdez,
    ],
    pricingPoints: ["No subscription", "Balance never expires", "Cost shown up front"],
  },
  explore: {
    items: EXPLORE_ITEMS,
  },
  pricing: {
    topUpPacks: [
      { id: "five", price: 5, note: "A few shots", accent: "#66fcfc" },
      { id: "fifty", price: 50, note: "Viral reels every day", accent: "#00fafa", popular: true },
      { id: "two-fifty", price: 250, note: "Ad campaign", accent: "#00e0e0" },
      { id: "thousand", price: 1000, note: "Full production", accent: "#00c8c8" },
      { id: "five-thousand", price: 5000, note: "Full movie", accent: "#22d3ee" },
      { id: "ten-thousand", price: 10000, note: "Billionaire era", accent: "#38bdf8" },
    ],
  },
  login: {
    hero: SHOWCASE_ITEMS.extraTime,
    thumbnails: [SHOWCASE_ITEMS.orangeRoom, SHOWCASE_ITEMS.ashfield, SHOWCASE_ITEMS.shibuya],
  },
  studio: {
    videoTakes: [SHOWCASE_ITEMS.extraTime, SHOWCASE_ITEMS.orangeRoom, SHOWCASE_ITEMS.ashfield],
    imageTakes: [SHOWCASE_ITEMS.freediver, SHOWCASE_ITEMS.shibuya, SHOWCASE_ITEMS.marcoValdez],
    audioTakes: [
      {
        id: "audio-1",
        title: "Neon Alley VO",
        posterAssetId: ASSET_IDS.shibuya,
        duration: "0:12",
        createdAt: "4 min ago",
      },
      {
        id: "audio-2",
        title: "Orange Room Score",
        posterAssetId: ASSET_IDS.orangeRoomPoster,
        duration: "0:30",
        createdAt: "22 min ago",
      },
      {
        id: "audio-3",
        title: "Last Light Ambience",
        posterAssetId: ASSET_IDS.freediver,
        duration: "0:18",
        createdAt: "1 hr ago",
      },
      {
        id: "audio-4",
        title: "Marco Valdez Theme",
        posterAssetId: ASSET_IDS.marcoValdez,
        duration: "0:24",
        createdAt: "3 hr ago",
      },
    ],
    referenceSamples: {
      subject: ASSET_IDS.marcoValdez,
      scene: ASSET_IDS.shibuya,
      product: ASSET_IDS.freediver,
      motion: ASSET_IDS.extraTimePoster,
    },
  },
};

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

  for (const key of keys) {
    await query(
      `insert into site_entries (key, data, updated_at)
       values ($1, $2::jsonb, now())
       on conflict (key) do update set
         data = excluded.data,
         updated_at = now()`,
      [key, JSON.stringify(SITE_ENTRIES[key])],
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
