import type { GenerationMode, GenerationTask, PriceUnit } from "@/components/studio/types";

export const QUOTE_URL = "/api/pricing/quote";
export const QUOTE_KIND = "create";
export const MICROS_PER_USD = 1_000_000;
export const PRICE_UNIT_SUFFIX: Record<PriceUnit, string> = {
  per_second: "/s",
  per_image: "/image",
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
    { task: "motion_control", label: "Motion Control" },
    { task: "image_to_video", label: "Image to Video" },
    { task: "first_last_frame", label: "First & Last Frame" },
    { task: "reference_image", label: "Reference Image" },
  ],
  image: [
    { task: "text_to_image", label: "Text to image" },
    { task: "image_to_image", label: "Image to image" },
    { task: "inpaint", label: "Inpaint" },
    { task: "upscale", label: "Upscale" },
    { task: "remove_background", label: "Remove background" },
    { task: "vectorize", label: "Vectorize" },
    { task: "reference_image", label: "Reference image" },
  ],
  audio: [
    { task: "text_to_speech", label: "Text to Speech" },
    { task: "text_to_music", label: "Create Music" },
    { task: "voice_change", label: "Voice Change" },
  ],
};

/** Icon keys understood by the navigation's feature icon registry. */
export const TASK_ICON_KEYS: Record<GenerationTask, string> = {
  text_to_video: "film",
  image_to_video: "image",
  first_last_frame: "camera",
  video_to_video: "clapperboard",
  motion_control: "disc-3",
  reference_image: "blocks",
  audio_to_video: "waves",
  text_to_image: "image",
  image_to_image: "blocks",
  inpaint: "pencil",
  upscale: "maximize-2",
  remove_background: "shapes",
  vectorize: "arrows-out",
  text_to_audio: "mic",
  text_to_speech: "mic",
  text_to_music: "music",
  voice_change: "sliders",
  image_to_audio: "music",
  audio_to_audio: "sliders",
  video_to_audio: "audio-lines",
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
  motion_control: {
    prompt: false,
    inputs: true,
    aspect: false,
    duration: false,
    resolution: true,
    audio: false,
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
  audio_to_video: {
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
  inpaint: {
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
    resolution: true,
    audio: false,
    consent: false,
  },
  remove_background: {
    prompt: false,
    inputs: true,
    aspect: false,
    duration: false,
    resolution: false,
    audio: false,
    consent: false,
  },
  vectorize: {
    prompt: false,
    inputs: true,
    aspect: false,
    duration: false,
    resolution: false,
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
  voice_change: {
    prompt: true,
    inputs: true,
    aspect: false,
    duration: true,
    resolution: true,
    audio: false,
    consent: false,
  },
  image_to_audio: {
    prompt: true,
    inputs: true,
    aspect: false,
    duration: true,
    resolution: true,
    audio: false,
    consent: false,
  },
  audio_to_audio: {
    prompt: true,
    inputs: true,
    aspect: false,
    duration: true,
    resolution: true,
    audio: false,
    consent: false,
  },
  video_to_audio: {
    prompt: true,
    inputs: true,
    aspect: false,
    duration: true,
    resolution: true,
    audio: false,
    consent: false,
  },
};

/** The roles each task reads, so a slot field only offers the relevant files. */
export const TASK_ROLES: Record<GenerationTask, readonly string[]> = {
  text_to_video: [],
  image_to_video: ["first_frame"],
  first_last_frame: ["first_frame", "last_frame"],
  video_to_video: ["source_video"],
  motion_control: ["reference_video", "reference_image"],
  reference_image: ["reference_image"],
  audio_to_video: ["reference_audio"],
  text_to_image: [],
  image_to_image: ["reference_image"],
  inpaint: ["reference_image", "mask_image"],
  upscale: ["source_image"],
  remove_background: ["source_image"],
  vectorize: ["source_image"],
  text_to_audio: [],
  text_to_speech: [],
  text_to_music: [],
  voice_change: ["reference_audio"],
  image_to_audio: ["reference_image"],
  audio_to_audio: ["reference_audio"],
  video_to_audio: ["source_video"],
};

export type GuideClip = "prompt" | "references" | "motion" | "character" | "generate";

export type TaskGuideStep = {
  title: string;
  detail: string;
  clip: GuideClip;
};

export type TaskGuide = {
  body: string;
  steps: readonly TaskGuideStep[];
};

/** What each task does, shown in the preview before a take is selected. */
export const TASK_GUIDES: Record<GenerationTask, TaskGuide> = {
  text_to_video: {
    body: "Describe a shot and the model generates an original clip.",
    steps: [
      { title: "Describe the shot", detail: "Subject, camera, light and motion.", clip: "prompt" },
      { title: "Add references", detail: "Optional images guide the look.", clip: "references" },
      { title: "Generate", detail: "Pick a model, length and resolution.", clip: "generate" },
    ],
  },
  reference_image: {
    body: "Describe a shot and guide it with images from your assets.",
    steps: [
      { title: "Describe the shot", detail: "Subject, camera, light and motion.", clip: "prompt" },
      { title: "Add references", detail: "Images steer the subject or style.", clip: "references" },
      { title: "Generate", detail: "Pick a model, length and resolution.", clip: "generate" },
    ],
  },
  image_to_video: {
    body: "Turn a still image into a moving shot.",
    steps: [
      { title: "Add a frame", detail: "Choose a start frame from assets.", clip: "references" },
      { title: "Describe motion", detail: "Camera move, subject action, pace.", clip: "prompt" },
      { title: "Generate", detail: "Pick a model, length and resolution.", clip: "generate" },
    ],
  },
  first_last_frame: {
    body: "Set the first and last frame, then let the model fill the motion.",
    steps: [
      { title: "Add frames", detail: "A start frame and an optional end frame.", clip: "references" },
      { title: "Describe motion", detail: "How the shot moves between them.", clip: "prompt" },
      { title: "Generate", detail: "Pick a model, length and resolution.", clip: "generate" },
    ],
  },
  video_to_video: {
    body: "Transform or restyle an existing clip.",
    steps: [
      { title: "Choose a clip", detail: "Pick a source video from assets.", clip: "references" },
      { title: "Describe the edit", detail: "Restyle, replace, extend or remove.", clip: "prompt" },
      { title: "Generate", detail: "Pick a model and output length.", clip: "generate" },
    ],
  },
  motion_control: {
    body: "Transfer motion from a short clip onto a character image.",
    steps: [
      { title: "Add motion", detail: "A 3–30s clip with one person.", clip: "motion" },
      { title: "Add a character", detail: "A clear face and body photo.", clip: "character" },
      { title: "Confirm and generate", detail: "Permission is required.", clip: "generate" },
    ],
  },
  audio_to_video: {
    body: "Build a video around an audio track.",
    steps: [
      { title: "Add audio", detail: "Choose a track from assets.", clip: "references" },
      { title: "Describe visuals", detail: "What should follow the sound.", clip: "prompt" },
      { title: "Generate", detail: "Pick a model and output length.", clip: "generate" },
    ],
  },
  text_to_image: {
    body: "Describe a frame and render a high-resolution still.",
    steps: [
      { title: "Describe the frame", detail: "Subject, light, lens and mood.", clip: "prompt" },
      { title: "Pick a shape", detail: "Aspect ratio and resolution.", clip: "generate" },
      { title: "Generate", detail: "Pick a model and render.", clip: "generate" },
    ],
  },
  image_to_image: {
    body: "Edit a reference image while keeping its composition.",
    steps: [
      { title: "Choose an image", detail: "Pick a reference from assets.", clip: "references" },
      { title: "Describe the edit", detail: "What should change or stay.", clip: "prompt" },
      { title: "Generate", detail: "Pick a model and resolution.", clip: "generate" },
    ],
  },
  inpaint: {
    body: "Replace part of an image with a prompt while keeping the rest intact.",
    steps: [
      { title: "Choose the image", detail: "Pick the source image from assets.", clip: "references" },
      { title: "Add a mask", detail: "White marks the area to replace.", clip: "references" },
      { title: "Describe and generate", detail: "Say what fills the masked area.", clip: "prompt" },
    ],
  },
  upscale: {
    body: "Increase the resolution of an image and sharpen its detail.",
    steps: [
      { title: "Choose an image", detail: "Pick the image to enlarge.", clip: "references" },
      { title: "Pick a scale", detail: "Choose 2x or 4x output.", clip: "generate" },
      { title: "Generate", detail: "Render the sharper version.", clip: "generate" },
    ],
  },
  remove_background: {
    body: "Cut the subject out of an image with a transparent background.",
    steps: [
      { title: "Choose an image", detail: "Pick an image from assets.", clip: "references" },
      { title: "Generate", detail: "The subject is separated from the background.", clip: "generate" },
      { title: "Download", detail: "Save the transparent PNG.", clip: "generate" },
    ],
  },
  vectorize: {
    body: "Trace a raster image into clean, scalable SVG vectors.",
    steps: [
      { title: "Choose an image", detail: "Pick an image from assets.", clip: "references" },
      { title: "Generate", detail: "The image is traced into vector shapes.", clip: "generate" },
      { title: "Download", detail: "Save the SVG for editing at any size.", clip: "generate" },
    ],
  },
  text_to_audio: {
    body: "Describe the voice, score or sound you want.",
    steps: [
      { title: "Describe the sound", detail: "Tone, instruments and pacing.", clip: "prompt" },
      { title: "Pick a format", detail: "Match the output to your edit.", clip: "generate" },
      { title: "Generate", detail: "Pick a model, length and format.", clip: "generate" },
    ],
  },
  text_to_speech: {
    body: "Turn a script into natural narration or character voices.",
    steps: [
      { title: "Write the script", detail: "Paste the lines you want spoken.", clip: "prompt" },
      { title: "Pick a voice", detail: "Choose the model and voice style.", clip: "generate" },
      { title: "Generate", detail: "Pick a length and audio format.", clip: "generate" },
    ],
  },
  text_to_music: {
    body: "Describe the score, mood or instruments and generate original music.",
    steps: [
      { title: "Describe the track", detail: "Genre, instruments and mood.", clip: "prompt" },
      { title: "Pick a format", detail: "Match the output to your edit.", clip: "generate" },
      { title: "Generate", detail: "Pick a model, length and format.", clip: "generate" },
    ],
  },
  voice_change: {
    body: "Revoice a recording while keeping its performance and timing.",
    steps: [
      { title: "Add audio", detail: "Choose the recording from assets.", clip: "references" },
      { title: "Describe the voice", detail: "Character, tone or delivery.", clip: "prompt" },
      { title: "Generate", detail: "Pick a model, length and format.", clip: "generate" },
    ],
  },
  image_to_audio: {
    body: "Turn an image into a matching soundscape or voice.",
    steps: [
      { title: "Add an image", detail: "Choose a frame from assets.", clip: "references" },
      { title: "Describe the sound", detail: "Mood, texture and pacing.", clip: "prompt" },
      { title: "Generate", detail: "Pick a model, length and format.", clip: "generate" },
    ],
  },
  audio_to_audio: {
    body: "Transform or restyle an existing track.",
    steps: [
      { title: "Add audio", detail: "Choose a clip from assets.", clip: "references" },
      { title: "Describe the edit", detail: "Style, instruments or mood.", clip: "prompt" },
      { title: "Generate", detail: "Pick a model, length and format.", clip: "generate" },
    ],
  },
  video_to_audio: {
    body: "Create sound effects or a score for a clip.",
    steps: [
      { title: "Add a clip", detail: "Choose a video from assets.", clip: "references" },
      { title: "Describe the sound", detail: "What should follow the picture.", clip: "prompt" },
      { title: "Generate", detail: "Pick a model, length and format.", clip: "generate" },
    ],
  },
};

/** Short looping demos for the empty preview, keyed by what the step does. */
export const GUIDE_CLIPS = {
  prompt: { src: "/studio/guides/prompt.mp4", poster: "/studio/guides/prompt.jpg" },
  references: { src: "/studio/guides/references.mp4", poster: "/studio/guides/references.jpg" },
  motion: { src: "/studio/guides/motion.mp4", poster: "/studio/guides/motion.jpg" },
  character: { src: "/studio/guides/character.mp4", poster: "/studio/guides/character.jpg" },
  generate: { src: "/studio/guides/generate.mp4", poster: "/studio/guides/generate.jpg" },
} as const;

export const AUDIO_GUIDE: TaskGuide = {
  body: "Describe the voice, score or sound you want.",
  steps: [
    { title: "Describe the sound", detail: "Tone, instruments and pacing.", clip: "prompt" },
    { title: "Pick a format", detail: "Match the output to your edit.", clip: "generate" },
    { title: "Generate", detail: "Pick a model, length and format.", clip: "generate" },
  ],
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
    copyPrompt: "Copy prompt",
    quality: "Quality",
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
      image: "Upload an image file to use it as a reference.",
      video: "Upload a video file to use it as a reference.",
      audio: "Upload an audio file to use it as a reference.",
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
    upTo: "Up to",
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
    character: "Character image",
    motion: "Motion video",
    source: "Source video",
    referenceImage: "Reference image",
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

/** Promotional labels for the model picker, keyed by catalog slug. */
export const MODEL_BADGES: Readonly<Record<string, string>> = {
  "seedance-2-5": "Top",
  "bytedance-seedance-2-5": "Top",
  "seedance-2-5-flash": "Hot",
  "kling-4-0": "Top",
  "klingai-video-4-0": "Top",
  "kling-3-0-pro": "Top",
  "kling-video-o1-pro": "New",
  "minimax-h3": "New",
  "minimax-h3-max": "Hot",
  "minimax-hailuo-2-3": "Hot",
  happywan: "New",
  "alibaba-happywan": "New",
  "wan-2-7": "New",
  "veo-3-1-fast": "Top",
  "runway-gen-4-5": "Hot",
  "luma-ray-3-2": "New",
  "vidu-q3": "New",
  "vidu-q3-turbo": "New",
  "pixverse-v6": "New",
  "nano-banana-3": "New",
  "google-gemini-nano-banana-3": "New",
  "nano-banana-pro": "Hot",
  "nano-banana-2": "New",
  "seedream-5-5": "Top",
  "bytedance-seedream-5-5": "Top",
  "seedream-5-0-pro": "New",
  "bytedance-seedream-5-0-pro": "New",
  "seedream-5-0-flash": "Hot",
  "flux-2-max": "Top",
  "flux-3-image": "New",
  "ideogram-4-5": "New",
  "recraft-v4-1": "New",
  "krea-3": "New",
  "kling-image-o3": "New",
};
