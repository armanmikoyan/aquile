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
    model: "Chronolab Motion 2",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion 2",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Motion Pro",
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
    model: "Chronolab Motion Turbo",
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
    model: "Chronolab Image 2",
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
    model: "Chronolab Image Pro",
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
    model: "Chronolab Image 2",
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
    model: "Chronolab Image 2",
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
    model: "Chronolab Image Pro",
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
    model: "Chronolab Image Pro",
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
    model: "Chronolab Image Pro",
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
    model: "Chronolab Image Pro",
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
    model: "Chronolab Image Pro",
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
    model: "Chronolab Image 2",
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
    model: "Chronolab Image Pro",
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
    model: "Chronolab Image Pro",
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
    model: "Chronolab Image Pro",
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
    model: "Chronolab Image Pro",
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

const SEED_TEMPLATES = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    sourceAssetId: ASSET_IDS.shibuya,
    name: "Product turntable",
    customizationOptions: {
      roles: ["product"],
      settings: { resolution: ["1080p"], duration: ["6s"], aspectRatio: ["1:1"] },
    },
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    sourceAssetId: ASSET_IDS.horseRiderVideo,
    name: "City push-in",
    customizationOptions: {
      roles: ["scene"],
      settings: { resolution: ["1080p"], duration: ["5s"], aspectRatio: ["16:9"] },
    },
  },
  {
    id: "20000000-0000-4000-8000-000000000003",
    sourceAssetId: ASSET_IDS.extraTimeVideo,
    name: "Motion transfer",
    customizationOptions: {
      roles: ["motion", "subject"],
      settings: { resolution: ["1080p"], duration: ["6s"], aspectRatio: ["9:16"] },
    },
  },
  {
    id: "20000000-0000-4000-8000-000000000004",
    sourceAssetId: ASSET_IDS.freediver,
    name: "Editorial image",
    customizationOptions: {
      roles: ["subject"],
      settings: { resolution: ["2 MP"], duration: [], aspectRatio: ["3:4"] },
    },
  },
];

const SITE_ENTRIES: Record<string, unknown> = {
  nav: {
    megaMenus: [
      {
        key: "image",
        label: "Image",
        eyebrow: "Image generation",
        title: "Images with a point of view",
        description: "Art-direct a frame with references, precise ratios and production-ready detail.",
        href: "/create/image",
        cta: "Open image studio",
        features: [
          {
            name: "Text to image",
            description: "Describe the frame. Get four directions.",
            href: "/create/image",
            icon: "image",
          },
          {
            name: "Reference mix",
            description: "Blend style, character and composition.",
            href: "/create/image",
            icon: "blocks",
          },
          {
            name: "Character",
            description: "Keep a face consistent across a series.",
            href: "/create/image",
            icon: "circle-user-round",
          },
          {
            name: "Product shot",
            description: "Studio scenes with accurate materials.",
            href: "/create/image",
            icon: "camera",
          },
          {
            name: "Relight",
            description: "Change the light, keep the subject.",
            href: "/create/image",
            icon: "wand-sparkles",
          },
          {
            name: "Upscale",
            description: "Print-ready detail up to 4x.",
            href: "/create/image",
            icon: "maximize-2",
          },
          {
            name: "Inpaint",
            description: "Replace a region and keep the rest intact.",
            href: "/create/image",
            icon: "pencil",
          },
        ],
        models: [
          {
            name: "Nano Banana 3",
            slug: "nano-banana-3",
            description: "Google's flagship image model for detailed edits and text.",
            badge: "New",
            vendor: "Google",
          },
          {
            name: "Seedream 5.5",
            slug: "seedream-5-5",
            description: "ByteDance stills with rich detail and reference control.",
            badge: "Top",
            vendor: "ByteDance",
          },
          {
            name: "GPT Image 2.6 Sunburst",
            slug: "gpt-image-2-6-sunburst",
            description: "OpenAI images with strong typography and layout.",
            vendor: "OpenAI",
          },
          {
            name: "FLUX 3.1 Image",
            slug: "flux-3-1-image",
            description: "High-fidelity stills and edits from Black Forest Labs.",
            vendor: "Black Forest Labs",
          },
          {
            name: "Ideogram 4.6",
            slug: "ideogram-4-6",
            description: "Type-led images and precise, clean edits.",
            vendor: "Ideogram",
          },
          {
            name: "Kling Image 4.0",
            slug: "kling-image-4-0",
            description: "Editorial and product stills with 8K detail.",
            vendor: "Kling AI",
          },
          {
            name: "Nano Banana 2.1",
            slug: "nano-banana-2-1",
            description: "Fast everyday images with consistent references.",
            vendor: "Google",
          },
          {
            name: "Seedream 5.0 Pro",
            slug: "seedream-5-0-pro",
            description: "High-detail stills with reliable prompt following.",
            badge: "New",
            vendor: "ByteDance",
          },
          {
            name: "FLUX 2 Pro",
            slug: "flux-2-pro",
            description: "Precise images and edits with strong realism.",
            vendor: "Black Forest Labs",
          },
          {
            name: "Recraft V4.1",
            slug: "recraft-v4-1",
            description: "Design-led art, vectors and brand assets.",
            badge: "New",
            vendor: "Recraft",
          },
          {
            name: "Qwen Image 3.0",
            slug: "qwen-image-3-0",
            description: "Affordable stills with sharp prompt adherence.",
            vendor: "Alibaba",
          },
          {
            name: "Grok Imagine Image 2.0",
            slug: "grok-imagine-image-2-0",
            description: "Fast, expressive images from xAI.",
            vendor: "xAI",
          },
          {
            name: "Nano Banana Pro",
            slug: "nano-banana-pro",
            description: "Google image generation and edits with reference control.",
            badge: "Hot",
            vendor: "Google",
          },
          {
            name: "Nano Banana 2",
            slug: "nano-banana-2",
            description: "Fast everyday images with stronger text.",
            badge: "New",
            vendor: "Google",
          },
          {
            name: "FLUX.2 Max",
            slug: "flux-2-max",
            description: "Maximum-detail stills from Black Forest Labs.",
            badge: "Top",
            vendor: "Black Forest Labs",
          },
          {
            name: "FLUX 3 Image",
            slug: "flux-3-image",
            description: "FLUX 3 stills with precise editing.",
            badge: "New",
            vendor: "Black Forest Labs",
          },
          {
            name: "Ideogram 4.5",
            slug: "ideogram-4-5",
            description: "Typography-led images with clean edits.",
            badge: "New",
            vendor: "Ideogram",
          },
          {
            name: "Seedream 5.0 Flash",
            slug: "seedream-5-0-flash",
            description: "Fast Seedream stills for high volume.",
            badge: "Hot",
            vendor: "ByteDance",
          },
          {
            name: "GPT Image 2.6 Flare",
            slug: "gpt-image-2-6-flare",
            description: "OpenAI images with expressive lighting.",
            vendor: "OpenAI",
          },
          {
            name: "Krea 3",
            slug: "krea-3",
            description: "Expressive stills and edits with fine control.",
            badge: "New",
            vendor: "Krea",
          },
          {
            name: "Qwen Image 3.0 Pro",
            slug: "qwen-image-3-0-pro",
            description: "Accurate prompt following and edits.",
            vendor: "Alibaba",
          },
          {
            name: "Kling Image O3",
            slug: "kling-image-o3",
            description: "Editorial stills with 8K detail.",
            badge: "New",
            vendor: "Kling AI",
          },
        ],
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
        eyebrow: "Motion generation",
        title: "Shots that hold up in the edit",
        description: "Generate cinematic motion from an image or a prompt, then keep the good takes.",
        href: "/create/video",
        cta: "Open video studio",
        features: [
          {
            name: "Text to video",
            description: "A complete shot from a written direction.",
            href: "/create/video",
            icon: "film",
          },
          {
            name: "Image to video",
            description: "Bring an image into motion with camera cues.",
            href: "/create/video",
            icon: "image",
          },
          {
            name: "Camera control",
            description: "Push, orbit, crane and rack focus.",
            href: "/create/video",
            icon: "clapperboard",
          },
          {
            name: "Motion transfer",
            description: "Apply movement from a reference clip.",
            href: "/create/video",
            icon: "disc-3",
          },
          {
            name: "Loop builder",
            description: "4 to 12 second loops",
            href: "/create/video",
            icon: "shapes",
          },
          {
            name: "Upscale",
            description: "Clean detail and extend to 4K.",
            href: "/create/video",
            icon: "maximize-2",
          },
          {
            name: "Extend",
            description: "Continue a shot for a longer cut.",
            href: "/create/video",
            icon: "arrows-out",
          },
        ],
        models: [
          {
            name: "Seedance 2.5",
            slug: "seedance-2-5",
            description: "Long multimodal takes with native audio and precise edits.",
            badge: "Top",
            vendor: "ByteDance",
          },
          {
            name: "Kling 4.0",
            slug: "kling-4-0",
            description: "Cinematic motion with native audio and 4K output.",
            badge: "Top",
            vendor: "Kling AI",
          },
          {
            name: "Wan 3.0",
            slug: "wan-3-0",
            description: "Multi-shot video with sound, references and extension.",
            vendor: "Alibaba",
          },
          {
            name: "Veo 3.1",
            slug: "veo-3-1",
            description: "Google video with native audio and film-grade detail.",
            vendor: "Google",
          },
          {
            name: "MiniMax H3",
            slug: "minimax-h3",
            description: "Fast, reference-driven video with native sound.",
            badge: "New",
            vendor: "MiniMax",
          },
          {
            name: "HappyWan",
            slug: "happywan",
            description: "Playful motion and expressive character video.",
            badge: "New",
            vendor: "Alibaba",
          },
          {
            name: "Grok Imagine Video 1.5",
            slug: "grok-video-1-5",
            description: "Quick ideation video with audio and image starts.",
            vendor: "xAI",
          },
          {
            name: "LTX 2.5 Fast",
            slug: "ltx-2-5-fast",
            description: "Low-cost drafts with audio and high frame rates.",
            vendor: "Lightricks",
          },
          {
            name: "Seedance 2.0",
            slug: "seedance-2-0",
            description: "Proven multimodal video with native audio.",
            vendor: "ByteDance",
          },
          {
            name: "Kling 4.0 Flash",
            slug: "kling-4-0-flash",
            description: "Fast 720p motion for quick iteration.",
            vendor: "Kling AI",
          },
          {
            name: "Wan 3.0 Prime",
            slug: "wan-3-0-prime",
            description: "Reference-led video with multi-shot control.",
            vendor: "Alibaba",
          },
          {
            name: "Vidu Q3",
            slug: "vidu-q3",
            description: "Character-consistent video with start and end frames.",
            badge: "New",
            vendor: "Vidu",
          },
          {
            name: "PixVerse V6",
            slug: "pixverse-v6",
            description: "Stylised motion with audio at low cost.",
            badge: "New",
            vendor: "PixVerse",
          },
          {
            name: "Runway Gen-4.5",
            slug: "runway-gen-4-5",
            description: "Film-grade motion and camera control from Runway.",
            badge: "Hot",
            vendor: "Runway",
          },
          {
            name: "Veo 3.1 Fast",
            slug: "veo-3-1-fast",
            description: "Google video with native audio and quicker turns.",
            badge: "Top",
            vendor: "Google",
          },
          {
            name: "Kling 3.0 Pro",
            slug: "kling-3-0-pro",
            description: "Director-grade motion with sound and 4K detail.",
            badge: "Top",
            vendor: "Kling AI",
          },
          {
            name: "Hailuo 2.3",
            slug: "minimax-hailuo-2-3",
            description: "Expressive character motion with strong physics.",
            badge: "Hot",
            vendor: "MiniMax",
          },
          {
            name: "Wan 2.7",
            slug: "wan-2-7",
            description: "High-fidelity motion with audio and references.",
            badge: "New",
            vendor: "Alibaba",
          },
          {
            name: "Seedance 2.5 Flash",
            slug: "seedance-2-5-flash",
            description: "Seedance detail at faster turnaround.",
            badge: "Hot",
            vendor: "ByteDance",
          },
          {
            name: "Ray3.2",
            slug: "luma-ray-3-2",
            description: "Luma motion with strong world consistency.",
            badge: "New",
            vendor: "Luma",
          },
          {
            name: "LTX 2.5 Pro",
            slug: "ltx-2-5-pro",
            description: "High-fidelity LTX with audio and extension.",
            vendor: "Lightricks",
          },
          {
            name: "Kling O1 Pro",
            slug: "kling-video-o1-pro",
            description: "Reasoning-led edits and multi-shot control.",
            badge: "New",
            vendor: "Kling AI",
          },
          {
            name: "PixVerse V6 Max",
            slug: "pixverse-v6-max",
            description: "Stylised motion with audio at higher fidelity.",
            vendor: "PixVerse",
          },
        ],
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
        eyebrow: "Audio generation",
        title: "Sound that carries the cut",
        description: "Generate voice, score and effects, then mix them into the scene.",
        href: "/create/audio",
        cta: "Open audio studio",
        features: [
          {
            name: "Text to speech",
            description: "Natural narration from a script.",
            href: "/create/audio",
            icon: "mic",
          },
          {
            name: "Voice clone",
            description: "Keep a voice consistent across takes.",
            href: "/create/audio",
            icon: "circle-user-round",
          },
          {
            name: "Music",
            description: "Score a scene from a prompt.",
            href: "/create/audio",
            icon: "music",
          },
          {
            name: "Sound effects",
            description: "Foley and ambience on demand.",
            href: "/create/audio",
            icon: "waves",
          },
          {
            name: "Lip sync",
            description: "Match dialogue to a performance.",
            href: "/create/audio",
            icon: "audio-lines",
          },
          {
            name: "Cleanup",
            description: "Remove noise and tighten the mix.",
            href: "/create/audio",
            icon: "wand-sparkles",
          },
          {
            name: "Stem split",
            description: "Separate dialogue, music and effects.",
            href: "/create/audio",
            icon: "sliders",
          },
        ],
        models: [
          {
            name: "Seed Audio 1.0",
            slug: "seed-audio-1-0",
            description: "ByteDance audio with natural speech and effects.",
            vendor: "ByteDance",
          },
          {
            name: "MiniMax Speech 2.8 HD",
            slug: "minimax-speech-2-8",
            description: "Expressive speech with voice cloning.",
            vendor: "MiniMax",
          },
          {
            name: "MiniMax Music 2.6",
            slug: "minimax-music-2-6",
            description: "Prompt-to-music with song structure control.",
            vendor: "MiniMax",
          },
          {
            name: "Lyria 3 Pro",
            slug: "lyria-3-pro",
            description: "Google music generation for score and ambience.",
            vendor: "Google",
          },
          {
            name: "Qwen3-TTS 1.7B",
            slug: "qwen3-tts-1-7b-customvoice",
            description: "Multilingual speech with custom voices.",
            vendor: "Alibaba",
          },
          {
            name: "Inworld TTS 2",
            slug: "inworld-tts-2",
            description: "Low-latency speech with emotional range.",
            vendor: "Inworld AI",
          },
          {
            name: "Fish Audio S2.1 Pro",
            slug: "fish-audio-s2-1-pro",
            description: "Fast voice cloning and multilingual speech.",
            vendor: "Fish Audio",
          },
          {
            name: "HeyGen Voice 1.0",
            slug: "heygen-voice-1-0",
            description: "Studio voiceovers matched to avatars.",
            vendor: "HeyGen",
          },
          {
            name: "Gemini 3.8 Flash TTS",
            slug: "gemini-3-8-flash-tts",
            description: "Fast, natural speech from Google.",
            vendor: "Google",
          },
          {
            name: "Mirelo SFX 1.5",
            slug: "mirelo-sfx-1-5",
            description: "Prompt-driven sound effects and foley.",
            vendor: "Mirelo",
          },
          {
            name: "ACE-Step 1.5 Turbo",
            slug: "ace-step-1-5-turbo",
            description: "Open music generation with quick takes.",
          },
        ],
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

async function seedTemplates(): Promise<void> {
  for (const template of SEED_TEMPLATES) {
    await query(
      `insert into templates (id, source_asset_id, name, customization_options, active)
       values ($1, $2, $3, $4::jsonb, true)
       on conflict (id) do update set
         source_asset_id = excluded.source_asset_id,
         name = excluded.name,
         customization_options = excluded.customization_options,
         active = true`,
      [template.id, template.sourceAssetId, template.name, JSON.stringify(template.customizationOptions)],
    );
  }

  logger.info(`Seeded ${SEED_TEMPLATES.length} templates.`);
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
    await seedTemplates();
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
