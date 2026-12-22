export type GenerateEmptyKind = "assets";

export const GENERATE_EMPTY_COPY: Record<GenerateEmptyKind, { title: string; description: string }> = {
  assets: {
    title: "No assets yet",
    description: "Upload a file or create something in Studio. You can reuse it in your next project.",
  },
};

export const GENERATE_EMPTY_ACTIONS = {
  video: "Generate a video",
  image: "Generate an image",
  trendingLabel: "Trending now",
  trendingDescription: "Choose a shot to try its prompt in Studio.",
  trendingAction: "See all",
} as const;
