import type { MediaSourceFilter } from "@/lib/media/types";

export const ASSETS_COPY = {
  title: "Assets",
  description: "Images, video and audio in your account. Every generation can use them as an input.",
  pickDescription: "Choose an image, video or audio clip to attach to your prompt.",
  pickCancel: "Back to composer",
  dropTitle: "Drop files here or click to upload",
  dropHint: "Images, video or audio, up to 50 MB per file",
  uploading: "Uploading...",
  uploadFailed: "The upload did not finish. Try again.",
  pageFailed: "Could not load more items.",
  retry: "Try again",
  sourceLabel: "Source",
  sourceFilterLabel: "Filter by source",
  filteredEmptyTitle: "No assets in this filter",
  filteredEmptyDescription: "Nothing in your account matches this source. Show everything to keep browsing.",
  showAll: "Show all assets",
  today: "Today",
  yesterday: "Yesterday",
  undated: "Earlier",
  sources: {
    all: "All",
    favorites: "Favorites",
    viral: "Viral",
    generated: "Generated",
    uploaded: "Uploaded",
  },
  storagePrefix: "assets/",
} as const;

export const SOURCE_FILTERS: { value: MediaSourceFilter; label: string }[] = [
  { value: "all", label: ASSETS_COPY.sources.all },
  { value: "generated", label: ASSETS_COPY.sources.generated },
  { value: "uploaded", label: ASSETS_COPY.sources.uploaded },
];
