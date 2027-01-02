import { encode, encodeImage } from "@/shared/encode";
import { createHash } from "node:crypto";
import type { ProviderJob } from "@/modules/generations";
import type { AspectRatio, OutputFile } from "@/modules/media";
import { FAKE_MEDIA } from "./constants";
import { renderGradientPng } from "./png";
import type { Gradient, Rgb } from "./types";
import { renderGradientVideo } from "./video";

/** What the media table's `aspect_ratio` check accepts; anything else stays null and width/height speak. */
const STORED_ASPECT_RATIOS = new Set<string>(["21:9", "16:9", "4:3", "4:5", "2:3", "1:1", "3:4", "9:16"]);

function even(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseAspect(ratio: string): { width: number; height: number } {
  const [width, height] = ratio.split(":").map((part) => Number.parseFloat(part));

  return width && height && Number.isFinite(width) && Number.isFinite(height)
    ? { width, height }
    : { width: 1, height: 1 };
}

function imageEdge(resolution: string): number {
  const thousands = /^([\d.]+)k$/i.exec(resolution.trim());

  if (thousands) return Math.round(Number.parseFloat(thousands[1]!) * 1024);

  const pixels = Number.parseInt(resolution, 10);

  return Number.isFinite(pixels) && pixels > 0 ? pixels : FAKE_MEDIA.imageDefaultEdge;
}

function videoEdge(resolution: string): number {
  const scanlines = /^(\d+)p$/i.exec(resolution.trim());
  const parsed = scanlines ? Number.parseInt(scanlines[1]!, 10) : Number.parseInt(resolution, 10);
  const height = Number.isFinite(parsed) && parsed > 0 ? parsed : FAKE_MEDIA.videoDefaultHeight;

  return clamp(height, 144, FAKE_MEDIA.videoMaxHeight);
}

/** A solid image sized so its longer edge is the requested resolution, capped for speed. */
export function imageSize(resolution: string, aspectRatio: string): { width: number; height: number } {
  const edge = Math.min(imageEdge(resolution), FAKE_MEDIA.imageMaxEdge);
  const aspect = parseAspect(aspectRatio);
  const width = aspect.width >= aspect.height ? edge : (edge * aspect.width) / aspect.height;
  const height = aspect.width >= aspect.height ? (edge * aspect.height) / aspect.width : edge;
  const scale = Math.min(1, FAKE_MEDIA.imageMaxEdge / Math.max(width, height));

  return {
    width: even(clamp(width * scale, FAKE_MEDIA.minDimension, FAKE_MEDIA.imageMaxEdge)),
    height: even(clamp(height * scale, FAKE_MEDIA.minDimension, FAKE_MEDIA.imageMaxEdge)),
  };
}

/** A clip sized by its scanline height, capped on both edges for a quick encode. */
export function videoSize(resolution: string, aspectRatio: string): { width: number; height: number } {
  const aspect = parseAspect(aspectRatio);
  const height = videoEdge(resolution);
  const width = (height * aspect.width) / aspect.height;
  const scale = Math.min(1, FAKE_MEDIA.videoMaxWidth / width, FAKE_MEDIA.videoMaxHeight / height);

  return {
    width: even(clamp(width * scale, FAKE_MEDIA.minDimension, FAKE_MEDIA.videoMaxWidth)),
    height: even(clamp(height * scale, FAKE_MEDIA.minDimension, FAKE_MEDIA.videoMaxHeight)),
  };
}

export function videoDurationMs(durationSeconds: number | null): number {
  const seconds = clamp(
    Math.round(durationSeconds ?? FAKE_MEDIA.videoDefaultDurationSeconds),
    1,
    FAKE_MEDIA.videoMaxDurationSeconds,
  );

  return seconds * 1000;
}

/** A retried task must render the same placeholder even on a different worker. */
function jobGradient(generationId: string): Gradient {
  const seed = createHash("sha256").update(generationId).digest();
  const { colorMin, colorMax } = FAKE_MEDIA;
  const range = colorMax - colorMin + 1;

  function channel(index: number) {
    return colorMin + (seed[index] % range);
  }

  const from: Rgb = [channel(0), channel(1), channel(2)];
  const to: Rgb = [channel(3), channel(4), channel(5)];
  const distance = from.reduce((sum, value, index) => sum + Math.abs(value - to[index]), 0);

  if (distance < FAKE_MEDIA.colorMinDistance) {
    const contrast = from[0] + from[1] + from[2] > (3 * (colorMin + colorMax)) / 2 ? colorMin : colorMax;
    return [from, [contrast, contrast, contrast]];
  }

  return [from, to];
}

function storedAspect(aspectRatio: string): AspectRatio | null {
  return STORED_ASPECT_RATIOS.has(aspectRatio) ? (aspectRatio as AspectRatio) : null;
}

const audioFormats = new Map<string, [string, string[]]>([
  ["MP3", ["audio/mpeg", ["-f", "mp3"]]],
  ["FLAC", ["audio/flac", ["-f", "flac"]]],
  ["OGG", ["audio/ogg", ["-c:a", "libopus", "-f", "ogg"]]],
  ["M4A", ["audio/mp4", ["-c:a", "aac", "-movflags", "frag_keyframe+empty_moov", "-f", "mp4"]]],
]);

/** Render what the job asked for: a repeatable gradient image or still clip. */
export async function renderFakeOutput(job: ProviderJob): Promise<OutputFile> {
  const { mode, resolution, aspectRatio, durationSeconds } = job.settings;
  if (mode === "audio") {
    const rate = 16000;
    const bytes = rate * 2 * Math.min(300, Math.max(1, durationSeconds ?? 5));
    const body = Buffer.alloc(44 + bytes);
    body.write("RIFF");
    body.writeUInt32LE(36 + bytes, 4);
    body.write("WAVEfmt ", 8);
    body.writeUInt32LE(16, 16);
    body.writeUInt16LE(1, 20);
    body.writeUInt16LE(1, 22);
    body.writeUInt32LE(rate, 24);
    body.writeUInt32LE(rate * 2, 28);
    body.writeUInt16LE(2, 32);
    body.writeUInt16LE(16, 34);
    body.write("data", 36);
    body.writeUInt32LE(bytes, 40);
    const format = audioFormats.get(resolution.trim().toUpperCase());
    return {
      body: format ? await encode(["-v", "error", "-i", "pipe:0", ...format[1], "pipe:1"], body) : body,
      contentType: format?.[0] ?? "audio/wav",
      width: null,
      height: null,
      durationMs: (bytes * 500) / rate,
      aspectRatio: null,
    };
  }
  const colors = jobGradient(job.generationId);
  const aspect = storedAspect(aspectRatio);

  if (mode === "video") {
    const { width, height } = videoSize(resolution, aspectRatio);
    const durationMs = videoDurationMs(durationSeconds);
    const video = await renderGradientVideo({
      width,
      height,
      durationSeconds: durationMs / 1000,
      colors,
      audio: job.settings.audio,
    });

    return {
      contentType: "video/mp4",
      body: video.body,
      width: video.width,
      height: video.height,
      durationMs: video.durationMs,
      aspectRatio: aspect,
    };
  }

  const { width, height } = imageSize(resolution, aspectRatio);

  const png = renderGradientPng(width, height, colors);
  const format = job.settings.task === "upscale" ? job.settings.outputFormat : "PNG";
  const codec = format === "JPG" ? "mjpeg" : format === "WEBP" ? "libwebp" : null;
  return {
    contentType: format === "JPG" ? "image/jpeg" : format === "WEBP" ? "image/webp" : "image/png",
    body: codec ? await encodeImage(png, codec) : png,
    width,
    height,
    durationMs: null,
    aspectRatio: aspect,
  };
}
