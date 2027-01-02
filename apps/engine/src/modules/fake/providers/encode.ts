import { execFile } from "node:child_process";
const MAX_BUFFER_BYTES = 32 * 1024 * 1024;
const RENDER_TIMEOUT_MS = 20_000;

export function encode(args: string[], input?: Buffer, executable: "ffmpeg" | "cwebp" = "ffmpeg"): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      executable,
      args,
      { encoding: "buffer", maxBuffer: MAX_BUFFER_BYTES, timeout: RENDER_TIMEOUT_MS },
      (error, stdout) => {
        if (error) reject(error);
        else resolve(stdout);
      },
    );
    if (input) {
      child.stdin?.on("error", (error) => {
        if ((error as NodeJS.ErrnoException).code !== "EPIPE") reject(error);
      });
      child.stdin?.end(input);
    }
  });
}

// Some macOS FFmpeg builds omit libwebp but ship the standalone encoder.
export async function encodeImage(png: Buffer, codec: "mjpeg" | "libwebp") {
  try {
    return await encode(["-v", "error", "-i", "pipe:0", "-c:v", codec, "-f", "image2pipe", "pipe:1"], png);
  } catch (error) {
    if (codec !== "libwebp" || !(error instanceof Error) || !error.message.includes("Unknown encoder")) throw error;
    return encode(["-quiet", "-o", "-", "--", "-"], png, "cwebp");
  }
}
