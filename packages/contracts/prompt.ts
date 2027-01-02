import type { GenerationTask, InputRole } from "./catalog";

type Sizing = "dimensions" | "resolution" | "source";
type Inputs = readonly { role: string }[];

interface ModelRules {
  speech?: boolean;
  min?: number;
  max?: number;
  optionalWith?: "frame" | "frameOrReference" | "media";
  frameSize?: Sizing;
  videoSize?: Sizing;
  referenceSize?: Sizing;
  mentions?: "seedance" | "kling" | "happywan";
}

const frameOptional: ModelRules = { optionalWith: "frame", frameSize: "resolution" };
const seedance: ModelRules = {
  min: 2,
  optionalWith: "media",
  frameSize: "resolution",
  videoSize: "resolution",
  mentions: "seedance",
};
const veo: ModelRules = { min: 2, max: 3000, frameSize: "resolution", videoSize: "source" };
const kling: ModelRules = { ...frameOptional, videoSize: "resolution", mentions: "kling" };
const happywan: ModelRules = { videoSize: "resolution", mentions: "happywan" };
const wan: ModelRules = { min: 2, optionalWith: "frameOrReference" };

export const modelRules = {
  "seedance-2-0": seedance,
  "seedance-2-5": seedance,
  "seedance-2-5-flash": seedance,
  "seedance-2-6": seedance,
  "seedance-2-6-flash": seedance,
  "veo-3-1": veo,
  "veo-3-1-fast": veo,
  "kling-3-0-pro": { min: 2, max: 2500, frameSize: "source" },
  "kling-4-0": kling,
  "kling-4-0-flash": kling,
  "kling-4-5-preview": frameOptional,
  "happyhorse-1-1": { ...frameOptional, max: 2500 },
  happywan,
  "happywan-prime": happywan,
  "wan-2-7": frameOptional,
  "wan-3-0": wan,
  "wan-3-0-prime": wan,
  "runway-gen-4-5": { max: 1000, optionalWith: "frame" },
  "minimax-h3": { min: 2, frameSize: "resolution" },
  "ltx-2-5-fast": { min: 2 },
  "ltx-2-5-pro": { min: 2 },
  "vidu-q3": { min: 2, max: 2000 },
  "muse-video-2": { videoSize: "source" },
  "pixverse-v6": { frameSize: "resolution", videoSize: "resolution", referenceSize: "resolution" },
  "pixverse-v6-max": { frameSize: "resolution" },
  "grok-video-1-5": {},
  "luma-ray-3-2": {},
  "nano-banana-2": { min: 3 },
  "nano-banana-2-1": { min: 3 },
  "nano-banana-3": { min: 3 },
  "nano-banana-pro": { min: 3 },
  "kling-image-o3": { max: 2500 },
  "kling-image-4-0": {},
  "flux-3-image": { min: 2 },
  "grok-imagine-image-2-0": {},
  "krea-3": {},
  "kling-lip-sync": {},
  "sync-lipsync-2": {},
  "real-esrgan": {},
  "recraft-v4-1": {},
  "minimax-music-2-6": { max: 2000 },
  "fish-audio-s2-1-pro": { speech: true, max: 3000 },
  "mirelo-sfx-1-5": { min: 2, max: 3000 },
  "ace-step-v1-5-turbo": { min: 2, max: 3000 },
  "minimax-speech-2-8": { speech: true },
  "lyria-3-pro": {},
} satisfies Record<string, ModelRules>;

export type ModelSlug = keyof typeof modelRules;

function rulesFor(slug: string): ModelRules {
  if (!Object.hasOwn(modelRules, slug)) return {};
  return modelRules[slug as ModelSlug];
}

function mediaRoles(inputs: Inputs) {
  const has = (role: InputRole) => inputs.some((input) => input.role === role);
  return {
    frame: has("first_frame") || has("last_frame"),
    reference: has("reference_image"),
    video: has("source_video"),
  };
}

export function inputSizing(slug: string, inputs: Inputs): Sizing {
  const rules = rulesFor(slug);
  const { video, frame, reference } = mediaRoles(inputs);
  if (video && rules.videoSize) return rules.videoSize;
  if (frame && rules.frameSize) return rules.frameSize;
  if (reference && rules.referenceSize) return rules.referenceSize;
  return "dimensions";
}

function requiresPrompt(rules: ModelRules, task: GenerationTask | null, media: ReturnType<typeof mediaRoles>) {
  if (task === "character_swap" || task === "motion_control") return false;
  if (task === "video_to_video" || task === "extend_video") return true;
  const { frame, reference, video } = media;
  switch (rules.optionalWith) {
    case "media":
      return !(frame || video || reference);
    case "frameOrReference":
      return !frame && !reference;
    case "frame":
      return !frame || reference;
    default:
      return true;
  }
}

const editInstructions: Partial<Record<GenerationTask, string>> = {
  character_swap:
    "Replace the main subject in @Video 1 with the character from @Image 1, preserving the scene and motion.",
  change_background: "Change the background and preserve the subject.",
  restyle: "Restyle the original image, preserving composition.",
  replace_object: "Replace the specified object, preserving its surroundings.",
};

function normalizePrompt(raw: string, rules: ModelRules, task: GenerationTask | null, reference: boolean) {
  if (rules.speech || task === "text_to_speech") return raw;
  const edit = task === "video_to_video" || task === "character_swap";
  return raw
    .replace(/@(Image|Video|Audio)\s+(\d+)\b/gi, (_, kind: string, index: string) => {
      if (rules.mentions === "seedance") return `@${kind}${index}`;
      if (edit && rules.mentions === "kling") return `<<<${kind.toLowerCase()}_${index}>>>`;
      if (
        (edit && rules.mentions === "happywan") ||
        (reference && task && ["image_to_image", "restyle", "change_background", "replace_object"].includes(task))
      )
        return `${kind} ${index}`;
      return " ";
    })
    .replace(/\s+/g, " ")
    .trim();
}

const studioLimit = 4000;

export function promptRules(slug: string, task: GenerationTask | null, inputs: Inputs, text: string | null) {
  const raw = text?.trim() ?? "";
  if (task === "lip_sync" || task === "video_to_audio")
    return { required: false, prompt: "", error: raw ? "This workflow does not accept a prompt." : null };
  if (task === "upscale")
    return { required: false, prompt: "", error: raw ? "Upscaling does not accept a prompt." : null };
  const rules = rulesFor(slug);
  const media = mediaRoles(inputs);
  const required = requiresPrompt(rules, task, media);
  const instruction = task && editInstructions[task];
  const prompt = normalizePrompt(
    instruction && (raw || task === "character_swap") ? [instruction, raw].join(" ").trim() : raw,
    rules,
    task,
    media.reference,
  );
  const length = Array.from(prompt).length;
  const { min = 1, max = studioLimit } = rules;
  let error: string | null = null;
  if (raw.length > studioLimit || length > max) error = `Use at most ${max} characters.`;
  else if (required && !length) error = "Enter a prompt.";
  else if (length && length < min) error = `Enter at least ${min} characters.`;
  return { required, prompt, error };
}
