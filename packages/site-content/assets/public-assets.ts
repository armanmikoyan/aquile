import type { SiteAsset } from "../types";
import { SEED_ASSETS } from "./index";

export function publicAssets(host: string): Record<string, SiteAsset> {
  const origin = new URL(`https://${host}`);
  if (origin.hostname !== host) throw new Error("STATIC_ASSETS_HOST must be a hostname only");
  return Object.fromEntries(
    SEED_ASSETS.map(({ id, storageKey, kind, width, height, durationMs, aspectRatio }) => {
      const url = `${origin.origin}/${storageKey.split("/").map(encodeURIComponent).join("/")}`;
      return [id, { id, url, kind, width, height, durationMs, aspectRatio }];
    }),
  );
}
