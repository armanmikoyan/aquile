import type { GenerationMode, GenerationTask, InputRole, PriceUnit } from "@/lib/catalog/types";

export const PRICE_UNIT_SUFFIX: Record<PriceUnit, string> = {
  per_second: "/s",
  per_image: "/image",
  per_render: "/render",
  per_character: "/character",
  per_byte: "/UTF-8 byte",
};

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

/** User-facing tools. Generate Video chooses its engine task from the attached inputs. */
export const STUDIO_TASKS: Record<GenerationMode, readonly StudioTaskTab[]> = {
  video: [
    { task: "text_to_video", label: "Generate Video" },
    { task: "motion_control", label: "Motion Control" },

    { task: "video_to_video", label: "Edit Video" },
    { task: "character_swap", label: "Character Swap" },
    { task: "lip_sync", label: "Lip Sync" },
    { task: "extend_video", label: "Extend Video" },
  ],
  image: [
    { task: "text_to_image", label: "Generate Image" },
    { task: "image_to_image", label: "Edit Image" },
    { task: "change_background", label: "Change Background" },
    { task: "restyle", label: "Restyle" },
    { task: "replace_object", label: "Replace Object" },

    { task: "upscale", label: "Upscale" },
  ],
  audio: [
    { task: "text_to_speech", label: "Text to Speech" },
    { task: "text_to_music", label: "Create Music" },
    { task: "text_to_audio", label: "Sound Effects" },
    { task: "video_to_audio", label: "From Video" },

    { task: "instrumental", label: "Instrumental" },
  ],
};

/** Icon keys understood by the navigation's feature icon registry. */
export const TASK_ICON_KEYS: Record<GenerationTask, string> = {
  text_to_video: "film",
  image_to_video: "image",
  first_last_frame: "camera",
  video_to_video: "clapperboard",
  extend_video: "maximize-2",
  motion_control: "sliders",
  lip_sync: "audio-lines",
  video_to_audio: "film",
  instrumental: "disc-3",
  change_background: "camera",
  restyle: "wand-sparkles",
  replace_object: "shapes",
  character_swap: "circle-user-round",
  reference_image: "blocks",
  text_to_image: "image",
  image_to_image: "blocks",
  upscale: "arrows-out",
  text_to_audio: "waves",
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

const VIDEO_FIELDS: TaskFieldSet = {
  prompt: true,
  inputs: true,
  aspect: true,
  duration: true,
  resolution: true,
  audio: true,
  consent: false,
};

/** Each tab exposes only the controls its workflow needs, like Sume's studios. */
export const TASK_FIELDS: Record<GenerationTask, TaskFieldSet> = {
  text_to_video: VIDEO_FIELDS,
  image_to_video: VIDEO_FIELDS,
  first_last_frame: VIDEO_FIELDS,
  video_to_video: VIDEO_FIELDS,
  extend_video: { ...VIDEO_FIELDS, aspect: false },
  motion_control: { ...VIDEO_FIELDS, aspect: false, duration: false, resolution: false },
  lip_sync: { ...VIDEO_FIELDS, prompt: false, aspect: false, duration: false, resolution: false, audio: false },
  video_to_audio: { ...VIDEO_FIELDS, prompt: false, aspect: false, duration: false, audio: false },
  instrumental: { ...VIDEO_FIELDS, inputs: false, aspect: false, audio: false },
  change_background: { ...VIDEO_FIELDS, duration: false, audio: false },
  restyle: { ...VIDEO_FIELDS, duration: false, audio: false },
  replace_object: { ...VIDEO_FIELDS, duration: false, audio: false },
  character_swap: VIDEO_FIELDS,
  reference_image: VIDEO_FIELDS,
  text_to_image: {
    prompt: true,
    inputs: true,
    aspect: true,
    duration: false,
    resolution: true,
    audio: false,
    consent: false,
  },
  upscale: {
    prompt: false,
    inputs: true,
    aspect: false,
    duration: false,
    resolution: false,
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
  extend_video: ["source_video"],
  motion_control: ["reference_image", "source_video"],
  lip_sync: ["source_video", "source_audio"],
  video_to_audio: ["source_video"],
  instrumental: [],
  change_background: ["reference_image"],
  restyle: ["reference_image"],
  replace_object: ["reference_image"],
  character_swap: ["source_video", "reference_image"],
  reference_image: ["reference_image"],
  text_to_image: [],
  image_to_image: ["reference_image"],
  upscale: ["reference_image"],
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
    settings: "Studio settings",
    openSettings: "Open settings",
    closeSettings: "Close settings",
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
    noMatches: "No assets match this filter.",
    noMatchesBody: "Try another source, upload a file, or find something to like in Explore.",
    noAssetsBody: "Upload a file or explore public work to like.",
    noViralBody: "System presets will appear here as we add them.",
    noFavorites: "No favorites yet",
    noFavoritesBody: "Like work in Explore and it will be ready here.",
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
      create: "Create",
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
      emptyBody: "Start a generation to track its progress and see the finished result here.",
      emptyAction: "Back to creation",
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

export const WORKFLOW_PARENT: Partial<Record<GenerationTask, GenerationTask>> = {
  motion_control: "text_to_video",
  character_swap: "video_to_video",
  lip_sync: "video_to_video",
  change_background: "image_to_image",
  restyle: "image_to_image",
  replace_object: "image_to_image",
  instrumental: "text_to_music",
  video_to_audio: "text_to_audio",
};
export const STANDARD_LABEL: Partial<Record<GenerationTask, string>> = {
  text_to_video: "Standard",
  video_to_video: "Custom Edit",
  image_to_image: "Custom Edit",
  text_to_music: "With vocals",
  text_to_audio: "From Text",
};
