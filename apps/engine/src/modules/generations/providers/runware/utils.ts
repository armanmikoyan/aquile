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
  return inputSizing(model?.slug ?? "", job.inputs) !== "dimensions";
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
      case "source_audio":
        inputs.audio = input.url;
        break;
      case "source_video":
        if (job.settings.task === "motion_control") inputs.referenceVideos = [input.url];
        else inputs.video = input.url;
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
    includeCost: true,
  };
  if (task === "upscale") {
    const [source] = job.inputs;
    if (
      mode !== "image" ||
      job.providerModelKey !== "runware:504@1" ||
      job.inputs.length !== 1 ||
      source?.role !== "reference_image" ||
      !source.url ||
      (resolution !== "4x" && resolution !== "2x")
    )
      throw invalidRequest("Invalid Real-ESRGAN input or output size.");
    return {
      ...request,
      taskType: "upscale",
      inputs: { image: source.url },
      upscaleFactor: resolution === "2x" ? 2 : 4,
      outputFormat: job.settings.outputFormat ?? "PNG",
    };
  }
  const model = catalog.findPinnedModel(job.providerModelKey);
  const veo = VEO_MODELS.has(job.providerModelKey);
  const seedance = SEEDANCE_MODEL.test(job.providerModelKey);
  const slug = model?.slug ?? "";
  const { prompt, error } = promptRules(slug, task, job.inputs, job.prompt);
  if (error) throw invalidRequest(error);

  const inputs = providerInputs(job);
  if (inputs) request.inputs = inputs;

  if (task === "lip_sync") {
    if (!inputs?.audio || !inputs.video || !model?.capabilities.tasks.includes("lip_sync"))
      throw invalidRequest("Lip Sync requires a video and audio track.");
    return request;
  }
  if (task === "motion_control") {
    if (!inputs?.referenceVideos || !inputs.referenceImages || !model?.capabilities.tasks.includes("motion_control"))
      throw invalidRequest("Choose a character and motion video.");
    request.providerSettings = {
      klingai: {
        characterOrientation: job.settings.orientation ?? "video",
        keepOriginalSound: job.settings.keepOriginalSound ?? true,
      },
    };
    if (prompt) request.positivePrompt = prompt;
    return request;
  }
  if (mode === "audio") {
    request.outputFormat = task === "video_to_audio" ? "WEBM" : resolution.trim().toUpperCase();
    // Without supplied lyrics, MiniMax requires a prompt-based lyrics or instrumental mode.
    if (job.settings.lyrics && model?.slug !== "minimax-music-2-6")
      throw invalidRequest("This model does not support lyrics.");
    if (job.settings.voice && job.providerModelKey !== MINIMAX_SPEECH)
      throw invalidRequest("This model does not support preset voices.");
    if (model?.slug === "minimax-music-2-6") {
      if (task === "instrumental") request.settings = { instrumental: true };
      else if (job.settings.lyrics) request.settings = { lyrics: job.settings.lyrics };
      else request.settings = { lyricsOptimizer: true };
    }
    const miniMax = job.providerModelKey === MINIMAX_SPEECH;
    if (miniMax || job.providerModelKey === FISH_SPEECH) {
      request.speech = miniMax ? { text: prompt, voice: job.settings.voice ?? MINIMAX_VOICE } : { text: prompt };
      return request;
    }
    if (task === "text_to_speech") throw invalidRequest(`Unsupported speech model: ${job.providerModelKey}.`);
  }

  const edit = editFamily(job);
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

  if ((mode === "video" || mode === "audio") && task !== "video_to_audio" && durationSeconds !== null)
    request.duration = durationSeconds;
  if (mode === "video") {
    if (inputs?.video && model?.slug === "luma-ray-3-2") delete request.duration;
    if (task === "extend_video" && (seedance || model?.slug.startsWith("happywan"))) {
      request.settings = { operation: "extend", audio };
    } else if (edit === "seedance" || edit === "happywan") {
      request.duration = "auto";
      request.settings = { operation: "edit", audio };
    } else if (edit === "kling") {
      if (model?.slug === "kling-4-0-flash") request.settings = { preserveAudio: audio };
    } else if (veo) request.providerSettings = { google: { generateAudio: audio } };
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
