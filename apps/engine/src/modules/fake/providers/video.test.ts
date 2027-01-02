import { renderFakeOutput } from "./render";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderGradientVideo } from "./video";

function ffmpegInstalled(): boolean {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function streams(body: Buffer): string[] {
  const directory = mkdtempSync(join(tmpdir(), "fake-video-"));

  try {
    const file = join(directory, "out.mp4");
    writeFileSync(file, body);

    return execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", file], {
      encoding: "utf8",
    })
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

describe.skipIf(!ffmpegInstalled())("renderGradientVideo", () => {
  it("encodes a playable MP4 with a real frame", async () => {
    const video = await renderGradientVideo({
      width: 64,
      height: 64,
      durationSeconds: 1,
      colors: [
        [10, 20, 30],
        [200, 150, 100],
      ],
      audio: false,
    });

    expect(video.body.subarray(4, 8).toString("latin1")).toBe("ftyp");
    expect(video.body.length).toBeGreaterThan(500);
    expect(video).toMatchObject({ width: 64, height: 64, durationMs: 1000 });
    expect(streams(video.body)).toEqual(["video"]);
  }, 20_000);

  it("adds an audio track when the job asks for sound", async () => {
    const video = await renderGradientVideo({
      width: 64,
      height: 64,
      durationSeconds: 1,
      colors: [
        [10, 20, 30],
        [200, 150, 100],
      ],
      audio: true,
    });

    expect(streams(video.body).toSorted()).toEqual(["audio", "video"]);
  }, 20_000);
});

describe.skipIf(!ffmpegInstalled())("local provider formats", () => {
  it.each(["MP3", "FLAC", "OGG", "M4A", "JPG", "WEBP"])("encodes %s", async (format) => {
    const image = format === "JPG" || format === "WEBP";
    const output = await renderFakeOutput({
      generationId: "fixture",
      modelId: "fixture",
      providerModelKey: "fixture",
      prompt: null,
      inputs: [],
      settings: {
        mode: image ? "image" : "audio",
        aspectRatio: "1:1",
        resolution: image ? "256" : format,
        outputFormat: image ? format : undefined,
        task: image ? "upscale" : null,
        audio: false,
        durationSeconds: 1,
      },
    });
    const codec = execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "stream=codec_name", "-of", "csv=p=0", "pipe:0"],
      { input: output.body, encoding: "utf8" },
    ).trim();
    expect(codec).toBe(
      ({ JPG: "mjpeg", OGG: "opus", M4A: "aac" } as Record<string, string>)[format] ?? format.toLowerCase(),
    );
  });
});
