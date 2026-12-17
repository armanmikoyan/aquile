import type { GenerationMode } from "@/modules/catalog";

export const RUNWARE_PROVIDER = {
  name: "runware",
  apiUrl: "https://api.runware.ai/v1",
  timeoutMs: 30_000,
  downloadTimeoutMs: 60_000,
  poll: {
    initialMs: 2_000,
    maxMs: 10_000,
    maxWaitMs: 270_000,
  },
} as const;

export const RUNWARE_TASK_TYPES: Readonly<Record<GenerationMode, string>> = {
  image: "imageInference",
  video: "videoInference",
  audio: "audioInference",
};

/** Image transforms that use a specialized Runware task instead of imageInference. */
export const RUNWARE_SPECIALIZED_TASK_TYPES: Readonly<Record<string, string>> = {
  upscale: "upscale",
  remove_background: "removeBackground",
  vectorize: "vectorize",
};

export const RUNWARE_URL_FIELDS: Readonly<Record<GenerationMode, string>> = {
  image: "imageURL",
  video: "videoURL",
  audio: "audioURL",
};

export const RUNWARE_FALLBACK_TYPES: Readonly<Record<GenerationMode, string>> = {
  image: "image/png",
  video: "video/mp4",
  audio: "audio/mpeg",
};

export const RUNWARE_AUDIO_TYPES: Readonly<Record<string, string>> = {
  MP3: "audio/mpeg",
  WAV: "audio/wav",
  FLAC: "audio/flac",
  OGG: "audio/ogg",
  M4A: "audio/mp4",
};

export const RUNWARE_VIDEO_TYPES: Readonly<Record<string, string>> = {
  MP4: "video/mp4",
  WEBM: "video/webm",
  MOV: "video/quicktime",
};

export const RUNWARE_PROMPT_HANDLE = /@(?:Image|Video|Audio)\s+\d+/gi;
