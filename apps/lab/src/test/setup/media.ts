import { beforeEach } from "vitest";
import { resetMediaCache } from "@/components/media-cache";
import { resetFavoriteOverrides } from "@/components/favorites/optimistic";
import { resetLikeBursts } from "@/components/favorites/like-burst";
import { resetRemovedAssets } from "@/components/media-viewer/removed";

beforeEach(() => {
  resetMediaCache();
  resetFavoriteOverrides();
  resetRemovedAssets();
  resetLikeBursts();
});
