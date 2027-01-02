import { execFileSync, spawnSync } from "node:child_process";
import { expect, it } from "vitest";
import { extractSoundEffects } from "./sound-effects";
it.skipIf(spawnSync("ffmpeg", ["-version"]).status !== 0)(
  "extracts a standalone audio file from the provider WebM",
  async () => {
    const video = execFileSync("ffmpeg", [
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "color=size=32x32:duration=0.2",
      "-f",
      "lavfi",
      "-i",
      "anullsrc=duration=0.2",
      "-f",
      "webm",
      "pipe:1",
    ]);
    for (const format of ["MP3", "WAV", "FLAC", "OGG"]) {
      const audio = await extractSoundEffects(video, format);
      const streams = execFileSync(
        "ffprobe",
        ["-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", "pipe:0"],
        { input: audio },
      );
      expect(streams.toString().trim()).toBe("audio");
    }
  },
  20000,
);
