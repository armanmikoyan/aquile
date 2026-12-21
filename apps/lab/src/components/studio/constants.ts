import type { GenerationMode, GenerationTask, InputRole, PriceUnit } from "@/lib/catalog/types";

export const PRICE_UNIT_SUFFIX: Record<PriceUnit, string> = {
  per_second: "/s",
  per_image: "/image",
  per_render: "/render",
};

export const SKELETON_BAR = "block rounded-full bg-surface-raised";
export const SKELETON_DETAIL = "block rounded-full bg-surface-inset";
export const SKELETON_SURFACE = "rounded-lg bg-surface-raised";
export const DURATION_SPOKEN_UNIT = "seconds";
export const ZERO_WIDTH_SPACE = "\u200b";

export const GENERATION_MODES: readonly GenerationMode[] = ["video", "image", "audio"];

export const STUDIO_LABELS: Record<GenerationMode, string> = {
  video: "Video Studio",
  image: "Image Studio",
  audio: "Audio Studio",
};

export type StudioTaskTab = {
  task: GenerationTask;
  label: string;
};

/** Every workflow the engine can run, in the order each studio should present it. */
export const STUDIO_TASKS: Record<GenerationMode, readonly StudioTaskTab[]> = {
  video: [
    { task: "text_to_video", label: "Create Video" },
    { task: "video_to_video", label: "Edit Video" },
    { task: "image_to_video", label: "Image to Video" },
    { task: "first_last_frame", label: "First & Last Frame" },
    { task: "reference_image", label: "Reference Image" },
  ],
  image: [
    { task: "text_to_image", label: "Text to image" },
    { task: "image_to_image", label: "Image to image" },
    { task: "reference_image", label: "Reference image" },
  ],
  audio: [
    { task: "text_to_speech", label: "Text to Speech" },
    { task: "text_to_music", label: "Create Music" },
  ],
};

/** Icon keys understood by the navigation's feature icon registry. */
export const TASK_ICON_KEYS: Record<GenerationTask, string> = {
  text_to_video: "film",
  image_to_video: "image",
  first_last_frame: "camera",
  video_to_video: "clapperboard",
  reference_image: "blocks",
  text_to_image: "image",
  image_to_image: "blocks",
  text_to_audio: "mic",
  text_to_speech: "mic",
  text_to_music: "music",
};

export const DEFAULT_TASK: Record<GenerationMode, GenerationTask | null> = {
  video: "text_to_video",
  image: "text_to_image",
  audio: "text_to_speech",
};

export type TaskFieldSet = {
  prompt: boolean;
  inputs: boolean;
  aspect: boolean;
  duration: boolean;
  resolution: boolean;
  audio: boolean;
  consent: boolean;
};

/** Each tab exposes only the controls its workflow needs, like Sume's studios. */
export const TASK_FIELDS: Record<GenerationTask, TaskFieldSet> = {
  text_to_video: {
    prompt: true,
    inputs: true,
    aspect: true,
    duration: true,
    resolution: true,
    audio: true,
    consent: false,
  },
  image_to_video: {
    prompt: true,
    inputs: true,
    aspect: true,
    duration: true,
    resolution: true,
    audio: true,
    consent: false,
  },
  first_last_frame: {
    prompt: true,
    inputs: true,
    aspect: true,
    duration: true,
    resolution: true,
    audio: true,
    consent: false,
  },
  video_to_video: {
    prompt: true,
    inputs: true,
    aspect: true,
    duration: true,
    resolution: true,
    audio: true,
    consent: false,
  },
  reference_image: {
    prompt: true,
    inputs: true,
    aspect: true,
    duration: true,
    resolution: true,
    audio: true,
    consent: false,
  },
  text_to_image: {
    prompt: true,
    inputs: false,
    aspect: true,
    duration: false,
    resolution: true,
    audio: false,
    consent: false,
  },
  image_to_image: {
    prompt: true,
    inputs: true,
    aspect: true,
    duration: false,
    resolution: true,
    audio: false,
    consent: false,
  },
  text_to_audio: {
    prompt: true,
    inputs: false,
    aspect: false,
    duration: true,
    resolution: true,
    audio: false,
    consent: false,
  },
  text_to_speech: {
    prompt: true,
    inputs: false,
    aspect: false,
    duration: true,
    resolution: true,
    audio: false,
    consent: false,
  },
  text_to_music: {
    prompt: true,
    inputs: false,
    aspect: false,
    duration: true,
    resolution: true,
    audio: false,
    consent: false,
  },
};

/** The roles each task reads, so a slot field only offers the relevant files. */
export const TASK_ROLES: Record<GenerationTask, readonly InputRole[]> = {
  text_to_video: [],
  image_to_video: ["first_frame"],
  first_last_frame: ["first_frame", "last_frame"],
  video_to_video: ["source_video"],
  reference_image: ["reference_image"],
  text_to_image: [],
  image_to_image: ["reference_image"],
  text_to_audio: [],
  text_to_speech: [],
  text_to_music: [],
};

export const MAX_ACTIVE_RENDERS = 3;
export const GENERATIONS_PAGE_SIZE = 20;

export const STUDIO_COPY = {
  header: {
    video: "Video",
    image: "Image",
    audio: "Audio",
  },
  controls: {
    prompt: "Prompt",
    placeholders: {
      video: "Describe the shot, subject and movement",
      image: "Describe the frame, light and lens",
      audio: "Describe the voice, score or sound",
    },
    library: "Assets",
    add: "Add",
    addReference: "Add reference",
    noAssets: "No assets yet.",
    noViral: "No viral presets yet.",
    noUploadsByKind: {
      image: "No image uploads yet",
      video: "No video uploads yet",
      audio: "No audio uploads yet",
    },
    noUploadsBodyByKind: {
      image: "Upload an image file.",
      video: "Upload a video file.",
      audio: "Upload an audio file.",
    },
    openAssets: "Open assets",
    upload: "Upload",
    uploading: "Uploading...",
    uploadFailed: "The upload did not finish. Try again.",
    uploadWrongTypeByKind: {
      image: "Choose an image file.",
      video: "Choose a video file.",
      audio: "Choose an audio file.",
    },
    explore: "Explore assets",
    required: "Required",
    requiredFields: "Required fields",
    optional: "Optional",
    remove: "Remove",
    done: "Done",
    selected: "selected",
    search: "Search assets",
    noMatches: "No assets match this filter.",
    noMatchesBody: "Try another source, upload a file, or find something to like in Explore.",
    noAssetsBody: "Upload a file or explore public work to like.",
    noViralBody: "System presets will appear here as we add them.",
    noFavorites: "No favorites yet",
    noFavoritesBody: "Like work in Explore and it will be ready here.",
    noFavoriteMatches: "No favorites match this search",
    noFavoriteMatchesBody: "Try another search, or like more work in Explore.",
    showAll: "Show all assets",
    referenceOrder: "Type @ to reference an attached asset.",
    referenceAssets: "@assets",
    noReferences: "No attached assets yet.",
    noMatchingReferences: "No matching references.",
    clear: "Clear",
    model: "Model",
    aspectRatio: "Aspect ratio",
    duration: "Duration",
    resolution: "Resolution",
    format: "Format",
    audio: "Audio",
    pricing: "Calculating price",
    generate: {
      video: "Generate video",
      image: "Generate image",
      audio: "Generate audio",
      signIn: "Sign in to generate",
    },
    queuing: "Queuing…",
    renderLimit: "3 renders in progress",
  },
  unavailable: {
    title: "Models are unavailable",
    body: "We couldn't load the models right now. Try again in a moment.",
  },
  preview: {
    title: "Preview",
    tabs: {
      guide: "How it works",
      generations: "My generations",
    },
    generating: {
      video: "Rendering your video…",
      image: "Rendering your image…",
      audio: "Rendering your audio…",
      submitting: "Sending to the queue…",
      queued: "Queued",
      running: "Rendering now",
      body: "You can keep working. This take will appear in Output when it's ready.",
    },
    output: {
      session: "This session",
      prompt: "Prompt",
      attached: "Attached",
      assets: "Assets",
      settings: "Settings",
      noPrompt: "No prompt",
      emptyTitle: "Nothing rendered yet",
      emptyBody: "Press Generate to start a take. Renders in this session appear here.",
      readyTitle: "Your take is ready",
      readyBody: "Open it in Assets to download or use it in another generation.",
      failedTitle: "This render didn't finish",
      failedBody: "The take failed before producing an output. Reuse the settings and try again.",
      openAsset: "Open asset",
      reuse: "Reuse settings",
      remove: "Remove generation",
      confirmRemove: "Confirm remove",
      cancel: "Cancel",
      retry: "Try again",
      audioFeature: "Text to Speech",
      model: "Model",
      cost: "Cost",
      nativeAudio: "Native",
      status: {
        submitting: "Submitting",
        queued: "Queued",
        running: "Rendering",
        succeeded: "Ready",
        failed: "Failed",
      },
      untitled: "Untitled take",
    },
    downloadPreview: "Download preview",
    moreOptions: "More options",
    play: "Play preview",
    image: "image",
    imageUnit: "1 MP",
    times: { video: "00:02", image: "00:00", audio: "0:00" },
    pause: "Pause",
    volume: "Volume",
    mute: "Mute",
    unmute: "Unmute",
    seek: "Seek",
    fullscreen: "Fullscreen",
    download: "Download",
  },
  takes: {
    title: "All generations",
    viewAll: "View all",
    emptyTitle: "No generations yet",
    emptyBody: "Your generated video and image takes appear here. Select one to preview it in the studio.",
    loading: "Loading more generations",
  },
  queue: {
    title: "Generation queued",
    submittingTitle: "Queuing your generation",
    submittingBody: "Holding the price while your job joins the queue.",
    acceptedBody: "is queued. The price is held until it renders, and refunded if it fails.",
    keepDirecting: "Keep directing",
    openLibrary: "Open assets",
    recipe: "Recipe",
    reserved: "reserved.",
    retry: "Try again",
    errorTitle: "Generation didn't start",
    errorBody: "Couldn't start this generation. Try again.",
    fundsTitle: "Not enough balance",
    fundsBody: "Your balance is too low for this generation. Top up and try again.",
    addCredits: "Add credits",
    signInTitle: "Sign in to generate",
    signInBody: "Sign in to run this generation and keep it in your assets.",
    signIn: "Sign in",
  },
};

export const STUDIO_PREVIEW_SIZES = "(max-width: 1024px) 100vw, 1600px";
