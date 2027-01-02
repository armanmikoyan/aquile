import type { GenerationTask } from "@/lib/catalog/types";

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
  extend_video: {
    body: "Continue your video beyond its final frame.",
    steps: [
      { title: "Input", detail: "Add a video", clip: "references" },
      { title: "Details", detail: "Describe what happens next", clip: "prompt" },
      { title: "Finish", detail: "Choose the extension length", clip: "generate" },
    ],
  },
  motion_control: {
    body: "Transfer movement from a clip to your character.",
    steps: [
      { title: "Input", detail: "Add a character image", clip: "references" },
      { title: "Details", detail: "Choose a motion clip", clip: "prompt" },
      { title: "Finish", detail: "Set the orientation", clip: "generate" },
    ],
  },
  lip_sync: {
    body: "Match mouth movements to a new audio track.",
    steps: [
      { title: "Input", detail: "Choose a video with a visible face", clip: "references" },
      { title: "Details", detail: "Upload the spoken audio", clip: "prompt" },
      { title: "Finish", detail: "Check the clip length", clip: "generate" },
    ],
  },
  video_to_audio: {
    body: "Create synchronized sound effects from a video.",
    steps: [
      { title: "Input", detail: "Choose a short clip", clip: "references" },
      { title: "Details", detail: "Select an audio format", clip: "prompt" },
      { title: "Finish", detail: "Generate sound effects", clip: "generate" },
    ],
  },
  instrumental: {
    body: "Create music without vocals.",
    steps: [
      { title: "Input", detail: "Describe the mood", clip: "references" },
      { title: "Details", detail: "Specify the instruments", clip: "prompt" },
      { title: "Finish", detail: "Generate your track", clip: "generate" },
    ],
  },
  change_background: {
    body: "Give your subject a new setting.",
    steps: [
      { title: "Input", detail: "Add the original image", clip: "references" },
      { title: "Details", detail: "Describe the new setting", clip: "prompt" },
      { title: "Finish", detail: "Generate the edit", clip: "generate" },
    ],
  },
  restyle: {
    body: "Change the visual style of an image.",
    steps: [
      { title: "Input", detail: "Add the original image", clip: "references" },
      { title: "Details", detail: "Describe the desired style", clip: "prompt" },
      { title: "Finish", detail: "Generate the edit", clip: "generate" },
    ],
  },
  replace_object: {
    body: "Replace an object in a scene.",
    steps: [
      { title: "Input", detail: "Add the original image", clip: "references" },
      { title: "Details", detail: "Name the object and replacement", clip: "prompt" },
      { title: "Finish", detail: "Generate the edit", clip: "generate" },
    ],
  },
  character_swap: {
    body: "Replace a character while keeping the original scene and motion.",
    steps: [
      { title: "Choose a video", detail: "Add the clip with the scene you want to keep.", clip: "references" },
      {
        title: "Add your character",
        detail: "Choose a clear image. If several people appear, specify who to replace.",
        clip: "prompt",
      },
      { title: "Generate", detail: "Review the swap and generate your video.", clip: "generate" },
    ],
  },
  text_to_audio: {
    body: "Describe a sound effect or add a video to match.",
    steps: [
      { title: "Describe the sound", detail: "Include the setting, timing and texture.", clip: "prompt" },
      { title: "Pick a format", detail: "Match the output to your edit.", clip: "generate" },
      { title: "Generate", detail: "Pick a model, length and format.", clip: "generate" },
    ],
  },
  text_to_speech: {
    body: "Turn a script into natural narration or character voices.",
    steps: [
      { title: "Write the script", detail: "Paste the lines you want spoken.", clip: "prompt" },
      { title: "Pick a voice", detail: "Choose the model and voice style.", clip: "generate" },
      { title: "Generate", detail: "Choose an audio format and generate the speech.", clip: "generate" },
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
  body: "Describe a sound effect or add a video to match.",
  steps: [
    { title: "Describe the sound", detail: "Include the setting, timing and texture.", clip: "prompt" },
    { title: "Pick a format", detail: "Match the output to your edit.", clip: "generate" },
    { title: "Generate", detail: "Pick a model, length and format.", clip: "generate" },
  ],
};
