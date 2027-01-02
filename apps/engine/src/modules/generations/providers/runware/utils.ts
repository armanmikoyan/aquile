import type { AspectRatio, OutputFile } from "@/modules/media";
import type { ProviderJob } from "../types";
import { inputSizing, promptRules } from "@aquile/contracts/prompt";
import { catalog } from "@/modules/catalog";
import {
  FISH_SPEECH,
  MINIMAX_SPEECH,
  MINIMAX_VOICE,
  RUNWARE_AUDIO_TYPES,
  RUNWARE_FALLBACK_TYPES,
  RUNWARE_PROMPT_HANDLE,
  RUNWARE_TASK_TYPES,
  RUNWARE_URL_FIELDS,
  RUNWARE_VIDEO_TYPES,
  SEEDANCE_MODEL,
  VEO_MODELS,
} from "./constants";
import { RunwareError, type RunwareTaskResult } from "./client";

const STORED_ASPECT_RATIOS = new Set<string>(["21:9", "16:9", "4:3", "4:5", "2:3", "1:1", "3:4", "9:16"]);

function invalidRequest(message: string): RunwareError {
  return new RunwareError("unsupported_settings", message, false);
}

function editFamily(job: ProviderJob) {
  if (job.settings.task !== "video_to_video" && job.settings.task !== "character_swap") return;
  if (SEEDANCE_MODEL.test(job.providerModelKey)) return "seedance";
  if (job.providerModelKey.startsWith("alibaba:happywan@")) return "happywan";
  if (job.providerModelKey.startsWith("klingai:kling-video@4.0")) return "kling";
}

/** These video models take the aspect ratio from a frame or source clip. */
function usesInputSize(job: ProviderJob): boolean {
  const model = catalog.findPinnedModel(job.providerModelKey);
  if (model) return inputSizing(model.slug, job.inputs) !== "dimensions";
  return (
    job.settings.mode === "video" &&
    (editFamily(job) || VEO_MODELS.has(job.providerModelKey) || SEEDANCE_MODEL.test(job.providerModelKey)) &&
    job.inputs.some(({ role }) => role === "first_frame" || role === "source_video")
  );
}

function dimensionsFor(job: ProviderJob): { width: number; height: number } | null {
  const { mode, resolution, aspectRatio } = job.settings;
  if (mode === "audio" || resolution === "Original" || aspectRatio === "Original" || usesInputSize(job)) return null;

  const preset = job.presets?.find(
    (size) => size.resolution.toLowerCase() === resolution.toLowerCase() && size.aspectRatio === aspectRatio,
  );
  if (!preset) throw invalidRequest(`No Runware preset for ${job.providerModelKey}: ${resolution} (${aspectRatio}).`);
  return { width: preset.width, height: preset.height };
}

/** Seedance addresses references by numbered mentions. Other models don't use the studio handles. */
export function cleanPrompt(prompt: string | null, seedance = false): string | null {
  if (!prompt) return null;

  const cleaned = prompt
    .replace(RUNWARE_PROMPT_HANDLE, seedance ? "@$1$2" : " ")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || null;
}

/** Map catalog roles to the nested Runware `inputs` fields. */
export function providerInputs(job: ProviderJob): Record<string, unknown> | undefined {
  const inputs: Record<string, unknown> = {};
  let firstFrame: string | undefined;
  let lastFrame: string | undefined;
  const referenceImages: string[] = [];

  for (const input of job.inputs) {
    switch (input.role) {
      case "first_frame":
        firstFrame = input.url;
        break;
      case "last_frame":
        lastFrame = input.url;
        break;
      case "reference_image":
        referenceImages.push(input.url);
        break;
      case "source_video":
        inputs.video = input.url;
        break;
      default:
        throw invalidRequest(`Unsupported Runware input role: ${input.role}.`);
    }
  }

  if (lastFrame && !firstFrame) throw invalidRequest("A last frame requires a first frame.");
  if (firstFrame) inputs.frameImages = lastFrame ? [firstFrame, lastFrame] : [firstFrame];
  if (referenceImages.length > 0) inputs.referenceImages = referenceImages;

  return Object.keys(inputs).length > 0 ? inputs : undefined;
}

export function buildRunwareTask(job: ProviderJob, id: string): Record<string, unknown> {
  const { mode, resolution, durationSeconds, audio = false, task } = job.settings;
  const taskType = RUNWARE_TASK_TYPES[mode as keyof typeof RUNWARE_TASK_TYPES];
  if (!taskType) throw invalidRequest(`Unsupported Runware mode: ${mode}.`);
  const request: Record<string, unknown> = {
    taskType,
    taskUUID: id,
    model: job.providerModelKey,
    deliveryMethod: "async",
  };
  if (task === "upscale") {
    const [source] = job.inputs;
    if (
      mode !== "image" ||
      job.providerModelKey !== "runware:504@1" ||
      job.inputs.length !== 1 ||
      source?.role !== "reference_image" ||
      !source.url ||
      resolution !== "4x"
    )
      throw invalidRequest("Invalid Real-ESRGAN input or output size.");
    return {
      ...request,
      taskType: "upscale",
      inputs: { image: source.url },
      upscaleFactor: 4,
      outputFormat: job.settings.outputFormat ?? "PNG",
    };
  }
  const veo = VEO_MODELS.has(job.providerModelKey);
  const model = catalog.findPinnedModel(job.providerModelKey);
  if (model) {
    const { error } = promptRules(model.slug, task, job.inputs, job.prompt);
    if (error) throw invalidRequest(error);
  }
  const seedance = SEEDANCE_MODEL.test(job.providerModelKey);
  const inputs = providerInputs(job);
  if (inputs) request.inputs = inputs;

  if (mode === "audio") {
    request.outputFormat = resolution.trim().toUpperCase();
    // Without supplied lyrics, MiniMax requires a prompt-based lyrics or instrumental mode.
    if (model?.slug === "minimax-music-2-6") request.settings = { lyricsOptimizer: true };
    const miniMax = job.providerModelKey === MINIMAX_SPEECH;
    if (miniMax || job.providerModelKey === FISH_SPEECH) {
      if (!job.prompt?.trim()) throw invalidRequest("Speech requires text.");
      if (!miniMax && Array.from(job.prompt).length > 3000)
        throw invalidRequest("Fish speech exceeds 3000 characters.");
      request.speech = miniMax ? { text: job.prompt, voice: MINIMAX_VOICE } : { text: job.prompt };
      return request;
    }
    if (task === "text_to_speech") throw invalidRequest(`Unsupported speech model: ${job.providerModelKey}.`);
  }

  const edit = editFamily(job);
  let text = job.prompt;
  if (edit === "happywan" || (task === "image_to_image" && inputs?.referenceImages))
    text = text?.replace(RUNWARE_PROMPT_HANDLE, "$1 $2") ?? null;
  if (edit === "kling")
    text =
      text?.replace(
        RUNWARE_PROMPT_HANDLE,
        (_, kind: string, index: string) => `<<<${kind.toLowerCase()}_${index}>>>`,
      ) ?? null;
  const prompt = cleanPrompt(text, seedance);
  if (!prompt && (edit === "kling" || (edit && inputs?.referenceImages)))
    throw invalidRequest("Describe the video edit.");
  const length = Array.from(prompt ?? "").length;
  if (veo && (length < 2 || length > 3000)) throw invalidRequest("Veo requires a prompt of 2–3000 characters.");
  if (seedance && (prompt || !inputs) && length < 2) throw invalidRequest("Seedance requires at least 2 characters.");
  if (job.providerModelKey === "google:4@3" && length < 3)
    throw invalidRequest("Nano Banana 2 requires at least 3 characters.");
  if (prompt) request.positivePrompt = prompt;

  const dimensions = dimensionsFor(job);
  if (dimensions) {
    request.width = dimensions.width;
    request.height = dimensions.height;
  } else if (
    usesInputSize(job) &&
    inputSizing(model?.slug ?? "", job.inputs) !== "source" &&
    !(veo && inputs?.video) &&
    resolution !== "Original"
  ) {
    request.resolution = resolution;
  }

  if ((mode === "video" || mode === "audio") && durationSeconds !== null) request.duration = durationSeconds;
  if (mode === "video") {
    if (inputs?.video && model?.slug === "luma-ray-3-2") delete request.duration;
    if (edit === "seedance" || edit === "happywan") {
      request.duration = "auto";
      request.settings = { operation: "edit", audio };
    } else if (edit === "kling") request.settings = { preserveAudio: audio };
    else if (veo) request.providerSettings = { google: { generateAudio: audio } };
    else if (seedance || audio || model?.capabilities.audio || model?.slug.startsWith("happywan"))
      request.settings = { audio };
  }

  return request;
}

export function outputUrl(task: RunwareTaskResult, mode: string): string | null {
  const field = RUNWARE_URL_FIELDS[mode as keyof typeof RUNWARE_URL_FIELDS];
  const value = field ? task[field as keyof RunwareTaskResult] : null;

  return typeof value === "string" && value ? value : null;
}

function storedAspect(aspectRatio: string): AspectRatio | null {
  return STORED_ASPECT_RATIOS.has(aspectRatio) ? (aspectRatio as AspectRatio) : null;
}

function fallbackContentType(job: ProviderJob): string {
  const format = job.settings.resolution.trim().toUpperCase();

  if (job.settings.mode === "audio") {
    return RUNWARE_AUDIO_TYPES[format] ?? RUNWARE_FALLBACK_TYPES.audio;
  }

  if (job.settings.mode === "video") {
    return RUNWARE_VIDEO_TYPES[format] ?? RUNWARE_FALLBACK_TYPES.video;
  }

  if (job.settings.task === "upscale") {
    if (job.settings.outputFormat === "JPG") return "image/jpeg";
    if (job.settings.outputFormat === "WEBP") return "image/webp";
  }
  return RUNWARE_FALLBACK_TYPES.image;
}

function contentTypeFor(response: Response, job: ProviderJob): string {
  const header = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
  const fallback = fallbackContentType(job);
  const expectedKind = job.settings.mode === "audio" ? "audio/" : job.settings.mode === "video" ? "video/" : "image/";

  if (header.startsWith(expectedKind)) return header;

  return fallback;
}

export function toOutputFile(job: ProviderJob, response: Response, body: Buffer): OutputFile {
  const contentType = contentTypeFor(response, job);
  const dimensions = dimensionsFor(job);
  const durationMs =
    (job.settings.mode === "video" || job.settings.mode === "audio") && job.settings.durationSeconds !== null
      ? job.settings.durationSeconds * 1000
      : null;

  return {
    contentType,
    body,
    width: dimensions?.width ?? null,
    height: dimensions?.height ?? null,
    durationMs,
    aspectRatio: dimensions ? storedAspect(job.settings.aspectRatio) : null,
  };
}
