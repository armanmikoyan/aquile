import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { unprocessable } from "@/shared/utils";
import { MEDIA_ERRORS } from "./constants";

const probe = promisify(execFile);
const formats: Record<string, string> = {
  "image/png": "png_pipe",
  "image/jpeg": "jpeg_pipe",
  "image/webp": "webp_pipe",
  "video/mp4": "mov",
  "video/quicktime": "mov",
  "video/webm": "matroska",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/mp4": "mov",
  "audio/ogg": "ogg",
  "audio/flac": "flac",
};

interface ProbeResult {
  format?: { format_name?: string; duration?: string };
  frames?: { media_type: string; width?: number; height?: number }[];
}

/** Decode a bounded sample. Never pass remote URLs or user filenames to the decoder. */
export async function inspectMedia(body: Uint8Array, contentType: string) {
  const format = formats[contentType];
  if (!format || !body.length) throw unprocessable(MEDIA_ERRORS.mismatch);

  const directory = await mkdtemp(join(tmpdir(), "aquile-media-"));
  try {
    const file = join(directory, "input");
    await writeFile(file, body);
    const { stdout } = await probe(
      "ffprobe",
      [
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-format_whitelist",
        format,
        "-threads",
        "1",
        "-max_pixels",
        "67108864",
        "-read_intervals",
        "%+#32",
        "-show_entries",
        "format=format_name,duration:frame=media_type,width,height",
        "-of",
        "json",
        file,
      ],
      { timeout: 12000, maxBuffer: 256 * 1024 },
    );

    const { frames, format: container } = JSON.parse(stdout) as ProbeResult;
    const audio = contentType.startsWith("audio/");
    const frame = frames?.find((item) => item.media_type === (audio ? "audio" : "video"));
    const seconds = Number(container?.duration);
    if (!frame || !container?.format_name?.split(",").includes(format)) {
      throw unprocessable(MEDIA_ERRORS.mismatch);
    }

    return {
      width: frame.width ?? null,
      height: frame.height ?? null,
      durationMs: Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : null,
    };
  } catch (error) {
    if (error instanceof Error && "code" in error && typeof error.code === "number") {
      throw unprocessable(MEDIA_ERRORS.mismatch);
    }
    throw error;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
