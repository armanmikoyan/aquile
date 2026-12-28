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

export const TASK_GUIDES: Record<Exclude<GenerationTask, "text_to_image" | "image_to_image" | "upscale">, TaskGuide> & {
  text_to_image: { body: string };
  image_to_image: { body: string };
  upscale: { body: string };
} = {
  text_to_image: { body: "Describe a frame and render a high-resolution still." },
  upscale: { body: "Enhance detail and increase image resolution with AI." },
  image_to_image: { body: "Edit a reference image while keeping its composition." },
  text_to_video: {
    body: "Describe a shot and the model generates an original clip.",
    steps: [
      { title: "Describe the shot", detail: "Subject, camera, light and motion.", clip: "prompt" },
      { title: "Add references", detail: "Optional images guide the look.", clip: "references" },
      { title: "Generate", detail: "Pick a model, length and resolution.", clip: "generate" },
    ],
  },
  reference_image: {
    body: "Describe what you want and guide it with reference images.",
    steps: [
      { title: "Describe it", detail: "Subject, style, light and mood.", clip: "prompt" },
      { title: "Add references", detail: "Images steer the subject or style.", clip: "references" },
      { title: "Generate", detail: "Pick a model and output settings.", clip: "generate" },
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
      { title: "Add frames", detail: "A start frame and an end frame.", clip: "references" },
      { title: "Describe motion", detail: "How the shot moves between them.", clip: "prompt" },
      { title: "Generate", detail: "Pick a model, length and resolution.", clip: "generate" },
    ],
  },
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
