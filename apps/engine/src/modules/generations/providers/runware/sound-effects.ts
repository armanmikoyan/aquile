import { encode } from "@/shared/encode";

// Mirelo's video-conditioned mode returns a video container even for audioInference.
// WebM is streamable, so no temporary files or seekable input are needed.
export async function extractSoundEffects(video: Buffer, format: string) {
  const muxer = format.toLowerCase();
  if (!["mp3", "wav", "flac", "ogg"].includes(muxer)) throw new Error("Unsupported sound effect format");
  const result = await encode(
    [
      "-v",
      "error",
      "-protocol_whitelist",
      "pipe",
      "-f",
      "webm",
      "-i",
      "pipe:0",
      "-map",
      "0:a:0",
      "-vn",
      "-t",
      "10",
      "-f",
      muxer,
      "pipe:1",
    ],
    video,
  );
  if (!result.length) throw new Error("Missing sound effect track");
  return result;
}
