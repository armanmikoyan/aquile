import type { SeedAsset, SiteMediaSeed } from "./types";

// Remix directions describe the published footage. These text-only examples do not have reference assets.
const shots = [
  // https://wavespeed.ai/models/bytedance/seedance-2.5/video-extend https://static.wavespeed.ai/examples/6cdb9fa52e31388e71b65099f41d0272/1786101808943597861_Y0aktBKU.mp4
  {
    id: "antler-light",
    title: "Antler Light",
    category: "Nature",
    prompt:
      "Photograph a spotted stag resting in a pool of sunlight under a dense green canopy. Keep the angle low and just to the side so the pale antlers stand out against the darkness beneath the branches. Ease forward as the stag turns its muzzle and flicks an ear. Let small shifts of light travel over the spots on its back while the mossy roots behind it soften.",
    model: "Seedance 2.5",
    kind: "video",
    cost: 0,
    createdAt: "2026-12-30",
    duration: "0:04",
    assetId: "71c6340a-36e9-5535-ae7f-be911c83863e",
    wallAssetId: "855a6455-4e24-53e1-9959-0ae5e82b88fe",
    posterAssetId: "75d4937e-abf5-5967-9b91-92061ba795aa",
    width: 2560,
    height: 1440,
    durationMs: 4458,
    wallDurationMs: 4458,
  },
  // https://higgsfield.ai/seedance/2-5 https://static.higgsfield.ai/seedance-2.5/v2/examples/example-1.mp4
  {
    id: "prism-frames",
    title: "Prism Frames",
    category: "Fashion",
    prompt:
      "Float a single pair of translucent red sunglasses against a charcoal studio background. A hand reaching in from the right taps the temple, flipping the glasses into a blue finish. Bring in a second hand to present a pale pink pair, then fan the colors into a neat product lineup. Keep the rectangular lenses aligned as the pairs snap together again into one red hero shot.",
    model: "Seedance 2.5",
    kind: "video",
    cost: 0,
    createdAt: "2026-12-30",
    duration: "0:15",
    assetId: "ae90d3c9-eabe-5246-bf34-9dc97a0d2d2f",
    wallAssetId: "fb97d3c3-d35f-541a-a907-507ea0dc84ff",
    posterAssetId: "a94ceb64-f149-5f3c-a394-53e00135b40e",
    width: 2560,
    height: 1440,
    durationMs: 15042,
    wallDurationMs: 15042,
  },
  // https://fal.ai/kling-4.5 https://v3b.fal.media/files/b/0ab5fabf/C1n27qnH9n9BIT4sQ5r_S_output.mp4
  {
    id: "reef-descent",
    title: "Reef Descent",
    category: "Nature",
    prompt:
      "Glide above a coral reef beside a freediver in a dark wetsuit and long fins. Keep the reef on one side of the wide frame and deep blue open water on the other. A sea turtle swims close enough for its patterned shell to pass in front of the diver. Follow the diver’s masked face turning after it, then ease back as the swimmer heads out over the drop.",
    model: "Kling 4.5",
    kind: "video",
    cost: 0,
    createdAt: "2026-12-30",
    duration: "0:20",
    assetId: "68181c52-ab61-5a75-9b34-a81dfcf520a2",
    wallAssetId: "3d0d5ecf-226a-5c61-9695-0a1d68498a86",
    posterAssetId: "31758f5b-1bd6-5841-813c-9c76cad8dd45",
    width: 2176,
    height: 928,
    durationMs: 20042,
    wallDurationMs: 20042,
  },
  // https://wavespeed.ai/models/bytedance/seedance-2.5/video-edit-turbo https://static.wavespeed.ai/examples/307446380afa15ec77d7738e039e1d49/1786102751306249360_B1airBIR.mp4
  {
    id: "garden-companion",
    title: "Garden Companion",
    category: "Fashion",
    prompt:
      "On a bright garden lawn, frame a woman in a flowing magenta dress sitting beside a tall pale dog. Keep both faces at nearly the same height as she leans her cheek toward its head and draws it close with one arm. Let the dog look toward the camera and lift a front paw. Hold the folds of pink fabric against the grass with the hedge softly out of focus.",
    model: "Seedance 2.5",
    kind: "video",
    cost: 0,
    createdAt: "2026-12-30",
    duration: "0:04",
    assetId: "de039c7e-887d-5f9d-a640-3c58cd3f1c94",
    wallAssetId: "6d5d8790-9908-539f-9d52-44e19d31f6c5",
    posterAssetId: "8f817d25-6b94-5e7f-9e07-6a555262da17",
    width: 2560,
    height: 1440,
    durationMs: 4458,
    wallDurationMs: 4458,
  },
  // https://higgsfield.ai/@adilinthewildtempo/blogs/make-your-first-ai-commercial-with-higgsfield https://d2ol7oe51mr4n9.cloudfront.net/user_3D7pF85eDDrXn3u1fyXTHtGiEuM/73e80268-bc88-41c6-a756-1036f4ec1f78.mp4
  {
    id: "ribbon-courtyard",
    title: "Ribbon Courtyard",
    category: "Fashion",
    prompt:
      "Look out through a dark carriage entrance onto a pale stone château with a red convertible parked in the sun. A woman in a short black dress runs across the passage, trailing a long strip of pink fabric. Keep the fabric moving a beat behind her stride. Cut into the bright courtyard to catch a young man in a cream shirt turning his head toward the movement.",
    model: "Seedance 2.5",
    kind: "video",
    cost: 0,
    createdAt: "2026-12-30",
    duration: "0:04",
    assetId: "72c7a97d-9d2e-58f5-a8a9-b3959ff09f5e",
    wallAssetId: "fa97253d-e87c-5c80-b48e-f714448eb879",
    posterAssetId: "3107a94c-a0e3-5202-b4b1-718c3182a4dc",
    width: 4398,
    height: 1886,
    durationMs: 4500,
    wallDurationMs: 4500,
  },
  // https://higgsfield.ai/seedance/2-5 https://static.higgsfield.ai/seedance-2.5/v2/examples/example-219.mp4
  {
    id: "summit-selfie",
    title: "Summit Selfie",
    category: "Nature",
    prompt:
      "Begin on a cold mountain ridge before sunrise, a hiker small against blue snow and a violet horizon. Move into bright daylight with a close handheld view of a smiling woman in a knit cap, tinted glasses and a mustard jacket. Let her turn to show the glacier behind her. Sweep back out across the rough rocks until the sunlit peaks tower over the tiny figure again.",
    model: "Seedance 2.5",
    kind: "video",
    cost: 0,
    createdAt: "2026-12-30",
    duration: "0:15",
    assetId: "7398363e-794d-56ca-b2f7-3e0862a54c78",
    wallAssetId: "bdae52ff-9f8e-5a83-b102-3c276a8e0332",
    posterAssetId: "c80d670f-58cc-5967-a8e2-c62c91210414",
    width: 2688,
    height: 1152,
    durationMs: 15042,
    wallDurationMs: 15042,
  },
  // https://higgsfield.ai/@kaye_creatives/blogs/how-to-save-credits-magi-2-vs-seedance-2-5 https://d2ol7oe51mr4n9.cloudfront.net/user_3BzYKBq0yI9i3riEeuAc4tUq2Rp/c0670560-e3e7-4b7f-9c9b-f48ad95f2a0a.mp4
  {
    id: "velvet-window",
    title: "Photo Booth",
    category: "Portrait",
    prompt:
      "Film a young woman inside a vintage photo booth with a burgundy curtain and a narrow bright window on the right. She rests her arms on the ledge, the sleeves of a cherry-red turtleneck pulled down to her wrists. Lock the camera in place as each white flash catches a new pose. Move from a thoughtful stare to a profile, then back toward the lens with a quiet laugh.",
    model: "Kling 4.0",
    kind: "video",
    cost: 0,
    createdAt: "2026-12-30",
    duration: "0:10",
    assetId: "b933ecc8-b705-541c-b6c3-9fb36a0215d6",
    wallAssetId: "898df86f-c911-51cf-9284-f4655bd107a1",
    posterAssetId: "3e6c9fe4-1c5c-5419-b2c5-03a2794c255b",
    width: 2560,
    height: 1440,
    durationMs: 10042,
    wallDurationMs: 10042,
  },
  // https://higgsfield.ai/kling/3 https://static.higgsfield.ai/kling-3/features/feature-4.mp4
  {
    id: "broadside-spray",
    title: "Broadside Spray",
    category: "Cinematic",
    prompt:
      "Skim along the side of a wooden sailing ship with the setting sun shining through the rigging. Roll with the hull as it lifts on a swell, then plunge below the surface in one fluid move. Let the orange reflection break into ripples overhead as a plume of bubbles spreads through the green water. Hold low enough to see the dark shape passing through the disturbed surface.",
    model: "Kling 3.0",
    kind: "video",
    cost: 0,
    createdAt: "2026-12-30",
    duration: "0:08",
    assetId: "0b5cead5-b18f-5441-8bb0-f6c5a7b2cc92",
    wallAssetId: "6ff06a2e-d068-5d5b-95a5-6a4226e3d3c9",
    posterAssetId: "f260e49c-6845-5cda-a42e-26f3d91fdd3a",
    width: 2208,
    height: 936,
    durationMs: 8042,
    wallDurationMs: 8042,
  },
  // https://higgsfield.ai/@cinemon_studios/blogs/i-made-a-4k-higgsfield-chase-here-s-the-prompt-and-the-app-i-built-along-the-way https://d8j0ntlcm91z4.cloudfront.net/user_2wgancH1C5sQYqyaLZBDvG9bGY9/hf_20261205_031136_60faa973-42d2-4b2b-92f8-932a67c0f1e9.mp4
  {
    id: "apple-chase",
    title: "Apple Chase",
    category: "Cinematic",
    prompt:
      "Track backward through a dusty city street as a woman sprints away from a giant apple with rows of teeth. Cut to the apple tumbling between buildings, then drop alongside a silver sports car as she reaches it. Alternate tight views of the driver with a low pursuit shot as the car flies toward the apple’s open jaws. Finish above the street as a ball of orange flame pushes debris across the intersection.",
    model: "Seedance 2.5",
    kind: "video",
    cost: 0,
    createdAt: "2026-12-30",
    duration: "0:30",
    assetId: "c468091a-ee06-57fe-8945-85483d377b38",
    wallAssetId: "7ae5a5b4-89a8-58f4-82ad-e1701ea466ec",
    posterAssetId: "7b469d91-c3a7-5822-8b5f-2387a38bf3e0",
    width: 2688,
    height: 1152,
    durationMs: 30042,
    wallDurationMs: 30042,
  },
] as const;

export const brightVideos: SiteMediaSeed[] = shots.map(
  ({ width, height, durationMs, wallDurationMs, ...item }) => item,
);

const withOriginalAudio = new Set([
  "antler-light",
  "apple-chase",
  "broadside-spray",
  "garden-companion",
  "prism-frames",
  "reef-descent",
  "ribbon-courtyard",
  "summit-selfie",
]);

export const brightAssets = shots.flatMap<SeedAsset>((shot) => {
  const wide = shot.width / shot.height > 2;
  const previewWidth = wide ? 1008 : 960;
  const previewHeight = wide ? 432 : 540;
  function asset(id: string, file: string, width: number, height: number, durationMs: number | null): SeedAsset {
    const localPath = `videos/${shot.id}/${file}`;
    return {
      id,
      localPath,
      storageKey: `site/${localPath}`,
      width,
      height,
      durationMs,
      kind: durationMs === null ? "image" : "video",
      contentType: durationMs === null ? "image/jpeg" : "video/mp4",
      aspectRatio: wide ? "21:9" : "16:9",
    };
  }
  return [
    asset(
      shot.assetId,
      withOriginalAudio.has(shot.id) ? "original-audio/preview.mp4" : "preview.mp4",
      shot.width,
      shot.height,
      shot.durationMs,
    ),
    asset(shot.wallAssetId, "preview-wall.mp4", previewWidth, previewHeight, shot.wallDurationMs),
    asset(shot.posterAssetId, "poster.jpg", previewWidth, previewHeight, null),
  ];
});
