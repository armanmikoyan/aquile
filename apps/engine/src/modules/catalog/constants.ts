// Bound the size of parameter buffers and returned capability data.
export const MODEL_WRITE_BATCH_SIZE = 32;

export const GENERATION_MODES = ["video", "image", "audio"] as const;

export const MODEL_INPUT_KINDS = ["image", "video", "audio"] as const;

/** What a generation does with its inputs; mirrors the provider's task tags. */
export const GENERATION_TASKS = [
  "text_to_video",
  "image_to_video",
  "first_last_frame",
  "video_to_video",
  "extend_video",
  "motion_control",
  "lip_sync",
  "video_to_audio",
  "instrumental",
  "change_background",
  "restyle",
  "replace_object",
  "character_swap",
  "reference_image",
  "text_to_image",
  "image_to_image",
  "upscale",
  "text_to_audio",
  "text_to_speech",
  "text_to_music",
] as const;

/** The parts an input asset can play; each maps to one provider input field. */
export const INPUT_ROLES = ["first_frame", "last_frame", "reference_image", "source_video", "source_audio"] as const;

/** Which input roles a task must be given, so the engine can reject an incomplete job. */
export const TASK_INPUT_ROLES: Readonly<
  Record<(typeof GENERATION_TASKS)[number], readonly (typeof INPUT_ROLES)[number][]>
> = {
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
