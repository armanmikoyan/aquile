import { execFileSync, spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { inspectMedia } from "./inspect";

const installed = ["ffprobe", "ffmpeg"].every((name) => spawnSync(name, ["-version"]).status === 0);

describe.runIf(installed)("media inspection", () => {
  it("requires an actual decodable frame of the declared type", async () => {
    const png = execFileSync("ffmpeg", [
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "color=s=64x32",
      "-frames:v",
      "1",
      "-c:v",
      "png",
      "-f",
      "image2pipe",
      "-",
    ]);
    await expect(inspectMedia(png, "image/png")).resolves.toMatchObject({ width: 64, height: 32 });
    await expect(inspectMedia(png, "image/jpeg")).rejects.toThrow();
    await expect(inspectMedia(png.subarray(0, 20), "image/png")).rejects.toThrow();
  });
});

describe.runIf(installed)("provider files", () => {
  it("distinguishes an audio track from a video stream", async () => {
    const wav = execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=duration=0.2", "-f", "wav", "-"]);
    await expect(inspectMedia(wav, "audio/wav")).resolves.toMatchObject({ width: null });
    await expect(inspectMedia(wav, "video/mp4")).rejects.toThrow();

    const video = execFileSync("ffmpeg", [
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "color=s=64x32:d=1",
      "-c:v",
      "mpeg4",
      "-movflags",
      "frag_keyframe+empty_moov",
      "-f",
      "mp4",
      "-",
    ]);
    await expect(inspectMedia(video, "video/mp4")).resolves.toMatchObject({ width: 64, height: 32 });
    await expect(inspectMedia(video, "audio/mp4")).rejects.toThrow();
  });
});
