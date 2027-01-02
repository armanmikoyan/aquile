import { encode } from "@/shared/encode";
import { logger } from "@/infra/logger";
import { FALLBACK_MP4_BASE64, FAKE_MEDIA } from "./constants";
import type { Gradient, RenderedVideo, Rgb } from "./types";

function hex(color: Rgb): string {
  return `0x${color.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function fallback(): RenderedVideo {
  return {
    body: Buffer.from(FALLBACK_MP4_BASE64, "base64"),
    width: 160,
    height: 90,
    durationMs: 1000,
  };
}

/**
 * One gradient clip encoded with `ffmpeg` (a still frame, so it keeps the look
 * for its whole length). `audio` adds a silent AAC track so the output matches
 * a job that asked for sound. Without `ffmpeg`, a tiny bundled clip is returned
 * so the pipeline still has a playable file.
 */
export async function renderGradientVideo(input: {
  width: number;
  height: number;
  durationSeconds: number;
  colors: Gradient;
  audio: boolean;
}): Promise<RenderedVideo> {
  const { width, height, durationSeconds, colors, audio } = input;
  const [from, to] = colors;
  const args = [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-f",
    "lavfi",
    "-i",
    `gradients=s=${width}x${height}:r=${FAKE_MEDIA.frameRate}:c0=${hex(from)}:c1=${hex(to)}:speed=0:d=${durationSeconds}`,
  ];

  if (audio) args.push("-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100");

  args.push("-t", String(durationSeconds), "-map", "0:v:0");

  if (audio) args.push("-map", "1:a:0", "-c:a", "aac", "-b:a", "96k");
  else args.push("-an");

  args.push(
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "frag_keyframe+empty_moov",
    "-f",
    "mp4",
    "pipe:1",
  );

  try {
    const body = await encode(args);

    return { body, width, height, durationMs: durationSeconds * 1000 };
  } catch (error) {
    logger.warn({ err: error }, "ffmpeg unavailable; using bundled placeholder clip");

    return fallback();
  }
}
