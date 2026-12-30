import { communityAssets } from "../community-videos";
import { frontierAssets } from "../frontier-videos";
import { videoDropAssets } from "../video-drops";
import { collectionAssets } from "../collection";
import { images } from "./images";
import { videos } from "./videos";

export { ASSET_IDS } from "./ids";
export const SEED_ASSETS = [...images, ...collectionAssets, ...videos, ...videoDropAssets, ...communityAssets, ...frontierAssets];
