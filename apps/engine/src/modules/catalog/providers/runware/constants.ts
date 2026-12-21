export const RUNWARE_PROVIDER = "runware";

/** Public index of every Runware model, each linking to its published schema. */
export const RUNWARE_MODEL_INDEX_URL = "https://runware.ai/docs/models/index.json";

export const RUNWARE_TIMEOUT_MS = 15_000;

export const RUNWARE_SCHEMA_BATCH_SIZE = 6;

export const RUNWARE_LIVE_STATUS = "live";

export const RUNWARE_AUDIO_CAPABILITY = "audio";

export const MICROS_PER_USD = 1_000_000;

export const RUNWARE_MODES: Readonly<Record<string, string>> = {
  "text-to-video": "video",
  "image-to-video": "video",
  "video-to-video": "video",
  "text-to-image": "image",
  "image-to-image": "image",
  "text-to-audio": "audio",
};

/** Provider task tags translated to the catalog's canonical variants. */
export const RUNWARE_TASKS: Readonly<Record<string, string>> = {
  "text-to-video": "text_to_video",
  "image-to-video": "image_to_video",
  "video-to-video": "video_to_video",
  "text-to-image": "text_to_image",
  "image-to-image": "image_to_image",
  "text-to-audio": "text_to_audio",
};

export const RUNWARE_COST_UNITS: Readonly<Record<string, string>> = {
  durationSecond: "per_second",
  output: "per_image",
};

/** Speech models get the text-to-speech task in addition to the provider tag. */
export const RUNWARE_SPEECH_MODELS = /speech|tts|voice|clone|seed-audio|fishaudio|inworld|heygen|qwen.*customvoice/i;

/** Music models get the music task in addition to the provider tag. */
export const RUNWARE_MUSIC_MODELS = /music|lyria|score|ace-step|suno|\budio\b/i;

export const RUNWARE_VEO_MODELS = new Set(["google:3@2", "google:3@3", "google:veo@3.1-lite"]);
export const RUNWARE_SPEECH_SUPPORTED = new Set(["minimax:speech@2.8", "fishaudio:s2.1@pro"]);

/** A tilde marks an approximate ratio; the pixel constants remain exact. */
export const RUNWARE_PRESET_TITLE = /^(.+?) \(~?(\d+:\d+)\)$/;
