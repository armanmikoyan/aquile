/* One box per context: the mark is the model's anchor, and the logo keeps
   padding inside it so a bigger box reads as breathing room, not a bigger
   glyph. */
export const MODEL_MARK_SIZES = {
  sm: "size-7 rounded-md",
  md: "size-8 rounded-md",
  lg: "size-10 rounded-lg",
};

export const MODEL_MARK_LOGO_CLASSES = {
  sm: undefined,
  md: "size-4.5 rounded-md text-[0.625rem]",
  lg: "size-5 rounded-lg text-[0.6875rem]",
};

export const MODEL_LOGO_CLASSES = "size-4 shrink-0 rounded-sm object-contain";

export const MODEL_LOGO_FALLBACK_CLASSES =
  "flex size-4 shrink-0 items-center justify-center rounded-sm bg-surface-raised text-[0.5625rem] font-medium uppercase text-muted-foreground";

export const MODEL_LOGO_GLYPH_CLASSES = "size-2.5";

export const MODEL_BADGE_TONES: Readonly<Record<string, string>> = {
  New: "bg-brand/12 text-brand",
  Top: "bg-heart/12 text-heart",
  Hot: "bg-danger/12 text-danger",
  Soon: "bg-surface-hover text-muted-foreground",
  Uncapable: "bg-surface-hover text-muted-foreground",
};

export const MODEL_PICKER_COPY = {
  dialogLabel: "Choose a model",
  searchPlaceholder: "Search models",
  searchLabel: "Search models",
  groupsLabel: "Model groups",
  detailsLabel: "Model details",
  featured: "Featured",
  all: "All models",
  vendors: "Vendors",
  other: "Other",
  results: "Search results",
  noResults: "No models match your search",
  noResultsBody: "Try a model, vendor or capability name.",
  capabilities: "Capabilities",
  resolutions: "Resolutions",
  duration: "Duration",
  aspectRatios: "Aspect ratios",
  inputs: "Inputs",
  audio: "Audio",
  nativeAudio: "Native audio",
  silent: "Silent",
  unavailable: "Uncapable",
  inputLabels: { image: "Image", video: "Video", audio: "Audio" },
} as const;
