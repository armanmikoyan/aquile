import { horizonAssets } from "../horizon-videos";
import { sequenceAssets } from "../sequence-videos";
import { brightAssets } from "../bright-videos";
import { motionAssets } from "../motion-videos";
import { homePreviewAssets } from "../home-previews";
import { openingAssets } from "../video-openings";
import { communityAssets } from "../community-videos";
import { frontierAssets } from "../frontier-videos";
import { videoDropAssets } from "../video-drops";
import { collectionAssets } from "../collection";
import { images } from "./images";
import { videos } from "./videos";

export { ASSET_IDS } from "./ids";
export const SEED_ASSETS = [
  ...images,
  ...collectionAssets,
  ...videos,
  ...videoDropAssets,
  ...communityAssets,
  ...frontierAssets,
  ...openingAssets,
  ...motionAssets,
  ...brightAssets,
  ...sequenceAssets,
  ...horizonAssets,
  ...homePreviewAssets,
];
