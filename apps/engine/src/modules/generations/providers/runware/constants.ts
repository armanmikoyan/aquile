import type { GenerationMode } from "@/modules/catalog";

export const RUNWARE_PROVIDER = {
  name: "runware",
  apiUrl: "https://api.runware.ai/v1",
  timeoutMs: 30_000,
  maxOutputBytes: {
    image: 32 * 1024 * 1024,
    audio: 64 * 1024 * 1024,
    video: 256 * 1024 * 1024,
  },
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

export const RUNWARE_PROMPT_HANDLE = /@(Image|Video|Audio)\s+(\d+)\b/gi;
export const VEO_MODELS = new Set(["google:3@2", "google:3@3", "google:veo@3.1-lite"]);
export const SEEDANCE_MODEL = /^bytedance:seedance@/;
export const MINIMAX_SPEECH = "minimax:speech@2.8";
export const FISH_SPEECH = "fishaudio:s2.1@pro";
// MiniMax requires speech.voice and publishes this voice in its enum.
export const MINIMAX_VOICE = "English_expressive_narrator";
