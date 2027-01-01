import { randomInt } from "node:crypto";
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

function randomChannel() {
  return randomInt(FAKE_MEDIA.colorMin, FAKE_MEDIA.colorMax + 1);
}

export function randomColor(): Rgb {
  return [randomChannel(), randomChannel(), randomChannel()];
}

function colorDistance(a: Rgb, b: Rgb): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
}

export function randomGradient(): Gradient {
  const from = randomColor();
  let to = randomColor();

  for (let attempt = 0; attempt < 8 && colorDistance(from, to) < FAKE_MEDIA.colorMinDistance; attempt += 1) {
    to = randomColor();
  }

  return [from, to];
}

function storedAspect(aspectRatio: string): AspectRatio | null {
  return STORED_ASPECT_RATIOS.has(aspectRatio) ? (aspectRatio as AspectRatio) : null;
}

/** Render what the job asked for: a random gradient image, or a random gradient still clip. */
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
    return {
      body,
      contentType: "audio/wav",
      width: null,
      height: null,
      durationMs: (bytes * 500) / rate,
      aspectRatio: null,
    };
  }
  const colors = randomGradient();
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

  return {
    contentType: "image/png",
    body: renderGradientPng(width, height, colors),
    width,
    height,
    durationMs: null,
    aspectRatio: aspect,
  };
}
