import type { GenerationTask } from "@/lib/catalog/types";

export const MENU_ASSET_ROW =
  "absolute inset-x-[2%] top-[85%] grid -translate-y-1/2 grid-cols-3 gap-[2.75%] drop-shadow-lg";
export const MENU_ASSET_TILT = "first:-rotate-12 nth-2:rotate-8 last:-rotate-8";

export type GuideClip = "prompt" | "references" | "generate";

export type TaskGuideStep = {
  title: string;
  detail: string;
  clip: GuideClip;
};

export type TaskGuide = {
  body: string;
  steps: readonly TaskGuideStep[];
};

const CREATE_VIDEO_GUIDE = { body: "Describe a shot, add reference images, or set the first and last frames." };
type InteractiveGuide =
  | "text_to_video"
  | "image_to_video"
  | "first_last_frame"
  | "reference_image"
  | "text_to_image"
  | "image_to_image"
  | "upscale";

export const TASK_GUIDES: Record<Exclude<GenerationTask, InteractiveGuide>, TaskGuide> &
  Record<InteractiveGuide, { body: string }> = {
  text_to_image: { body: "Describe a frame and render a high-resolution still." },
  upscale: { body: "Enhance detail and increase image resolution with AI." },
  image_to_image: { body: "Edit a reference image while keeping its composition." },
  text_to_video: CREATE_VIDEO_GUIDE,
  reference_image: CREATE_VIDEO_GUIDE,
  image_to_video: CREATE_VIDEO_GUIDE,
  first_last_frame: CREATE_VIDEO_GUIDE,
  video_to_video: {
    body: "Transform or restyle an existing clip.",
    steps: [
      { title: "Choose a clip", detail: "Pick a source video from assets.", clip: "references" },
      { title: "Describe the edit", detail: "Describe what to change and what to keep.", clip: "prompt" },
      { title: "Generate", detail: "Review the settings and generate.", clip: "generate" },
    ],
  },
  character_swap: {
    body: "Replace a character while keeping the original scene and motion.",
    steps: [
      { title: "Choose a video", detail: "Add the clip with the scene you want to keep.", clip: "references" },
      {
        title: "Add your character",
        detail: "Choose a clear image and name the subject to replace in the prompt.",
        clip: "prompt",
      },
      { title: "Generate", detail: "Review the swap and generate your video.", clip: "generate" },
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
};

/** Short looping demos for the empty preview, keyed by what the step does. */
export const GUIDE_CLIPS = {
  prompt: { src: "/studio/guides/prompt.mp4", poster: "/studio/guides/prompt.jpg" },
  references: { src: "/studio/guides/references.mp4", poster: "/studio/guides/references.jpg" },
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
