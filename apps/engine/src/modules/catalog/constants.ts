export const GENERATION_MODES = ["video", "image", "audio"] as const;

export const MODEL_INPUT_KINDS = ["image", "video", "audio"] as const;

/** What a generation does with its inputs; mirrors the provider's task tags. */
export const GENERATION_TASKS = [
  "text_to_video",
  "image_to_video",
  "first_last_frame",
  "video_to_video",
  "motion_control",
  "reference_image",
  "audio_to_video",
  "text_to_image",
  "image_to_image",
  "text_to_audio",
  "image_to_audio",
  "audio_to_audio",
  "video_to_audio",
] as const;

/** The parts an input asset can play; each maps to one provider input field. */
export const INPUT_ROLES = [
  "first_frame",
  "last_frame",
  "reference_image",
  "source_video",
  "reference_video",
  "reference_audio",
] as const;

export const PROVIDER_COST_UNITS = ["per_second", "per_image"] as const;

export const DEFAULT_PROVIDER_COST_UNIT = PROVIDER_COST_UNITS[1];

/** Which input roles a task must be given, so the engine can reject an incomplete job. */
export const TASK_INPUT_ROLES: Readonly<
  Record<(typeof GENERATION_TASKS)[number], readonly (typeof INPUT_ROLES)[number][]>
> = {
  text_to_video: [],
  image_to_video: ["first_frame"],
  first_last_frame: ["first_frame", "last_frame"],
  video_to_video: ["source_video"],
  motion_control: ["reference_video", "reference_image"],
  reference_image: ["reference_image"],
  audio_to_video: ["reference_audio"],
  text_to_image: [],
  image_to_image: ["reference_image"],
  text_to_audio: [],
  image_to_audio: ["reference_image"],
  audio_to_audio: ["reference_audio"],
  video_to_audio: ["source_video"],
};
