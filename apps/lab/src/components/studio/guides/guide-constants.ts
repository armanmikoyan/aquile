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

export const IMAGE_GUIDE = {
  body: "Describe a frame and render a high-resolution still.",
  references: [],
  generateStart: 0,
  src: "/studio/guides/aurora-fox.webp",
  alt: "A red fox in the snow looking up at the northern lights",
  prompt: "A red fox in fresh snow under the northern lights",
  settings: [
    { label: "Model", options: ["FLUX 2 Pro", "Nano Banana 2", "Seedream 4.0"] },
    { label: "Ratio", options: ["1:1", "4:3", "16:9"] },
    { label: "Size", options: ["1K", "2K", "4K"] },
  ],
  pause: "Pause walkthrough",
  play: "Play walkthrough",
  steps: [
    { art: "prompt", title: "Write a prompt", detail: "Describe the subject, setting and light." },
    { art: "frame", title: "Choose your settings", detail: "Pick a model, resolution and aspect ratio." },
    { art: "result", title: "Click Generate", detail: "Review your image in My generations." },
  ],
  menuDuration: 40,
  pickAt: 27,
  duration: 206,
  label: "Example prompt",
} as const;

export const EDIT_GUIDE = {
  body: "Edit a reference image while keeping its composition.",
  references: [IMAGE_GUIDE],
  src: "/studio/guides/paper-fox.webp",
  alt: "The same fox in layered cut paper against a golden sunset",
  prompt: "Turn this into cut paper at sunset. Keep the fox’s pose.",
  drop: "Drop image here",
  settingsStart: 34,
  generateStart: 190,
  duration: 318,
  steps: [
    { art: "drop", title: "Choose an image", detail: "Drag your image into the reference area." },
    {
      art: "edit",
      title: "Describe the edit",
      detail: "Choose your settings, then say what to change and what to keep.",
    },
    IMAGE_GUIDE.steps[2],
  ],
} as const;

export const REFERENCE_GUIDE = {
  body: "Combine subjects, settings and styles from your references.",
  references: [IMAGE_GUIDE, { src: "/studio/guides/birch-trail.webp", alt: "A snowy birch forest at sunrise" }],
  src: "/studio/guides/fox-trail.webp",
  alt: "The fox crossing a snowy forest trail at sunrise",
  prompt: "The fox in @Image 1 crosses the trail in @Image 2 at sunrise.",
  picker: "Attached references",
  labels: ["@Image 1", "@Image 2"],
  mentions: [
    { open: 20, select: 38 },
    { open: 66, select: 96 },
  ],
  generateStart: 94,
  duration: 224,
  steps: [
    { art: "references", title: "Add references", detail: "Drag in a subject and a setting, one at a time." },
    {
      art: "mentions",
      title: "Mention your images",
      detail: "Type @ and choose an image each time you refer to it.",
    },
    IMAGE_GUIDE.steps[2],
  ],
} as const;

export const IMAGE_TASK_GUIDES = {
  text_to_image: IMAGE_GUIDE,
  image_to_image: EDIT_GUIDE,
  reference_image: REFERENCE_GUIDE,
} as const;

/** What each task does, shown in the preview before a take is selected. */
export const TASK_GUIDES: Record<Exclude<GenerationTask, "text_to_image" | "image_to_image">, TaskGuide> & {
  text_to_image: typeof IMAGE_GUIDE;
  image_to_image: typeof EDIT_GUIDE;
} = {
  text_to_image: IMAGE_GUIDE,
  image_to_image: EDIT_GUIDE,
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
