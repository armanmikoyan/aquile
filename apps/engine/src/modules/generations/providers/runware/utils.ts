import { randomUUID } from "node:crypto";
import type { AspectRatio, OutputFile } from "@/modules/media";
import type { ProviderJob } from "../types";
import {
  RUNWARE_AUDIO_TYPES,
  RUNWARE_FALLBACK_TYPES,
  RUNWARE_PROMPT_HANDLE,
  RUNWARE_SPECIALIZED_TASK_TYPES,
  RUNWARE_TASK_TYPES,
  RUNWARE_URL_FIELDS,
  RUNWARE_VIDEO_TYPES,
} from "./constants";
import type { RunwareTaskResult } from "./client";

const STORED_ASPECT_RATIOS = new Set<string>(["21:9", "16:9", "4:3", "4:5", "2:3", "1:1", "3:4", "9:16"]);

function parseAspect(ratio: string): { width: number; height: number } {
  const [width, height] = ratio.split(":").map((part) => Number.parseFloat(part));

  return width && height && Number.isFinite(width) && Number.isFinite(height)
    ? { width, height }
    : { width: 1, height: 1 };
}

function even(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

function imageDimensions(resolution: string, aspectRatio: string): { width: number; height: number } {
  const aspect = parseAspect(aspectRatio);
  const megapixels = /^([\d.]+)\s*MP$/i.exec(resolution.trim());
  const thousands = /^([\d.]+)k$/i.exec(resolution.trim());

  if (megapixels) {
    const pixels = Number.parseFloat(megapixels[1]!) * 1_000_000;
    const width = Math.sqrt(pixels * (aspect.width / aspect.height));
    const height = width / (aspect.width / aspect.height);

    return { width: even(width), height: even(height) };
  }

  const longEdge = thousands ? Number.parseFloat(thousands[1]!) * 1024 : 1024;
  const landscape = aspect.width >= aspect.height;
  const width = landscape ? longEdge : (longEdge * aspect.width) / aspect.height;
  const height = landscape ? (longEdge * aspect.height) / aspect.width : longEdge;

  return { width: even(width), height: even(height) };
}

function videoDimensions(resolution: string, aspectRatio: string): { width: number; height: number } {
  const aspect = parseAspect(aspectRatio);
  const scanlines = /^(\d+)p$/i.exec(resolution.trim());
  const thousands = /^([\d.]+)k$/i.exec(resolution.trim());

  if (thousands) {
    const longEdge = Number.parseFloat(thousands[1]!) * 1024;
    const landscape = aspect.width >= aspect.height;
    const width = landscape ? longEdge : (longEdge * aspect.width) / aspect.height;
    const height = landscape ? (longEdge * aspect.height) / aspect.width : longEdge;

    return { width: even(width), height: even(height) };
  }

  const height = scanlines ? Number.parseInt(scanlines[1]!, 10) : 720;
  const width = (height * aspect.width) / aspect.height;

  return { width: even(width), height: even(height) };
}

/** Pixel dimensions for the settings pair; audio has no dimensions. */
export function dimensionsFor(
  mode: string,
  resolution: string,
  aspectRatio: string,
): { width: number; height: number } | null {
  if (mode === "video") return videoDimensions(resolution, aspectRatio);
  if (mode === "image") return imageDimensions(resolution, aspectRatio);

  return null;
}

/** Remove the studio's @Image 1 / @Video 1 / @Audio 1 handles and tidy spacing. */
export function cleanPrompt(prompt: string | null): string | null {
  if (!prompt) return null;

  const cleaned = prompt.replace(RUNWARE_PROMPT_HANDLE, " ").replace(/\s+/g, " ").trim();

  return cleaned || null;
}

function specializedTaskType(task: string | null): string | null {
  return task ? (RUNWARE_SPECIALIZED_TASK_TYPES[task] ?? null) : null;
}

function upscaleFactor(resolution: string): number | null {
  const match = /^(\d+(?:\.\d+)?)x$/i.exec(resolution.trim());

  return match ? Number.parseFloat(match[1]!) : null;
}

/** Map catalog roles to the nested Runware `inputs` fields. */
export function providerInputs(job: ProviderJob): Record<string, unknown> | undefined {
  const inputs: Record<string, unknown> = {};
  const frames: string[] = [];
  const referenceImages: string[] = [];
  const referenceVideos: string[] = [];
  const referenceAudios: string[] = [];

  function add(key: string, value: string) {
    inputs[key] = value;
  }

  for (const input of job.inputs) {
    switch (input.role) {
      case "first_frame":
      case "last_frame":
        frames.push(input.url);
        break;
      case "reference_image":
        referenceImages.push(input.url);
        break;
      case "source_image":
        add("image", input.url);
        break;
      case "mask_image":
        add("maskImage", input.url);
        break;
      case "source_video":
        add("video", input.url);
        break;
      case "reference_video":
        referenceVideos.push(input.url);
        break;
      case "reference_audio":
        if (
          job.settings.mode === "audio" &&
          (job.settings.task === "audio_to_audio" || job.settings.task === "voice_change") &&
          isSingleAudioModel(job.providerModelKey)
        ) {
          add("audio", input.url);
        } else {
          referenceAudios.push(input.url);
        }
        break;
      default:
        break;
    }
  }

  if (frames.length > 0) inputs.frameImages = frames;
  if (referenceImages.length > 0) inputs.referenceImages = referenceImages;
  if (referenceVideos.length > 0) inputs.referenceVideos = referenceVideos;
  if (referenceAudios.length > 0) inputs.referenceAudios = referenceAudios;

  return Object.keys(inputs).length > 0 ? inputs : undefined;
}

function isSingleAudioModel(providerModelKey: string): boolean {
  return /ace-step|heygen|inworld|speech|voice|clone|fishaudio|qwen/i.test(providerModelKey);
}

export function buildRunwareTask(job: ProviderJob, id: string): Record<string, unknown> {
  const { mode, resolution, aspectRatio, durationSeconds, audio, task } = job.settings;
  const specialized = specializedTaskType(task);
  const taskType = specialized ?? RUNWARE_TASK_TYPES[mode as keyof typeof RUNWARE_TASK_TYPES] ?? "imageInference";
  const request: Record<string, unknown> = {
    taskType,
    taskUUID: id,
    model: job.providerModelKey,
    deliveryMethod: "async",
  };
  const prompt = cleanPrompt(job.prompt);

  if (prompt && !specialized) request.positivePrompt = prompt;

  if (
    !specialized &&
    (mode === "image" || mode === "video") &&
    resolution !== "Original" &&
    aspectRatio !== "Original"
  ) {
    const dimensions = dimensionsFor(mode, resolution, aspectRatio);

    if (dimensions) {
      request.width = dimensions.width;
      request.height = dimensions.height;
    }
  }

  if (task === "upscale") {
    const factor = upscaleFactor(resolution);

    if (factor !== null) request.upscaleFactor = factor;
  }

  if (mode === "video" || mode === "audio") {
    if (durationSeconds !== null) request.duration = durationSeconds;
  }

  if (mode === "video" && audio) request.settings = { audio: true };

  if (mode === "audio") {
    const format = resolution.trim().toUpperCase();

    if (format) request.outputFormat = format;
  }

  const inputs = providerInputs(job);

  if (inputs) request.inputs = inputs;

  return request;
}

export function newTaskUUID(): string {
  return randomUUID();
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
  const specialized = Boolean(specializedTaskType(job.settings.task));
  const dimensions = specialized
    ? null
    : dimensionsFor(job.settings.mode, job.settings.resolution, job.settings.aspectRatio);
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
    aspectRatio: job.settings.mode === "audio" || specialized ? null : storedAspect(job.settings.aspectRatio),
  };
}
