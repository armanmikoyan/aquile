import type { SeedAsset, SiteMediaSeed } from "./types";

const tiles = [
  {
    video: "1d444255-9085-5b4e-8e35-ce0fcaca21f1",
    id: "735a06f1-b04a-4e1d-a18b-248ebd0206b3",
    storageKey: "site/videos/pyramids-awake/tile-hd-v1.mp4",
    width: 1440,
    height: 618,
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  {
    video: "885faf8c-9982-5006-87aa-ad71eb1f6a77",
    id: "c4212f8b-f298-49c5-927a-26efef337e5a",
    storageKey: "site/videos/night-express/tile-hd-v1.mp4",
    width: 1440,
    height: 618,
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  {
    video: "f94e6771-f0fe-58bb-8f0b-377446959abf",
    id: "375f9a40-4ed4-46bd-8884-ad0eb413b63f",
    storageKey: "site/videos/clockwork-carnival/tile-hd-v1.mp4",
    width: 1440,
    height: 618,
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  {
    video: "af078aec-1aef-5884-bc02-c62c7d27bc02",
    id: "bf901b7e-1aef-4445-b0ce-c0ffdc940b5b",
    storageKey: "site/videos/cosmic-manta/tile-hd-v1.mp4",
    width: 1440,
    height: 618,
    durationMs: 10042,
    aspectRatio: "21:9",
  },
  {
    video: "5dddb354-ec38-5f62-9d08-b70e3d8b9128",
    id: "b4d95092-8f72-421e-9b1c-c65e9deaff37",
    storageKey: "site/videos/crystal-descent/tile-hd-v1.mp4",
    width: 1440,
    height: 618,
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  {
    video: "2b76b4af-d78c-59f3-a783-a47b63b83b1e",
    id: "124e4273-523c-4902-a06c-42fa6702b298",
    storageKey: "site/videos/pink-pursuit/tile-hd-v1.mp4",
    width: 1440,
    height: 618,
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  {
    video: "275e2ba0-ffaa-529f-9435-460e3087d9e3",
    id: "1bcf0959-0f39-4e26-a926-99305002a218",
    storageKey: "site/videos/plasma-tide/tile-hd-v1.mp4",
    width: 1440,
    height: 810,
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  {
    video: "89685aaf-a87f-54f2-8603-0ca926b01e30",
    id: "b5cb2cba-d349-4982-acc9-dfc8d31f739d",
    storageKey: "site/videos/brass-dragonfly/tile-hd-v1.mp4",
    width: 1440,
    height: 810,
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  {
    video: "c67f7725-1e8b-577d-821a-4f71a602d421",
    id: "7bfde7bc-61bd-4f71-b1d8-1509bada6205",
    storageKey: "site/videos/studio-portrait/tile-hd-v1.mp4",
    width: 1440,
    height: 810,
    durationMs: 5042,
    aspectRatio: "16:9",
  },
] as const;

export const homePreviewAssets: SeedAsset[] = tiles.map(({ video: _video, ...tile }) => ({
  ...tile,
  localPath: tile.storageKey.slice(5),
  kind: "video",
  contentType: "video/mp4",
}));

export function withHomePreview(item: SiteMediaSeed): SiteMediaSeed {
  const tile = tiles.find((t) => t.video === item.assetId);
  return tile ? { ...item, tileAssetId: tile.id } : item;
}
