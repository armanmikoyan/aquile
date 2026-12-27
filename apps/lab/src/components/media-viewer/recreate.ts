import type { MediaItem } from "@/lib/media/types";
import { aspectLabel } from "@/lib/site/utils";
import { assetKey } from "@/lib/media/utils";

const MIME_TYPE = /^[\w.+-]+\/[\w.+-]+$/;
export function cleanPrompt(prompt: string): string {
  const trimmed = prompt.trim();
  return MIME_TYPE.test(trimmed) ? "" : prompt;
}

export function rebuildHref(item: MediaItem, prompt: string) {
  const params = new URLSearchParams();
  if (item.origin) {
    params.set("recreate", assetKey(item));
    if (item.origin === "uploaded") params.set("upload", "1");
  } else {
    params.set("recreate", "example");
    if (item.assetId && item.kind !== "audio") {
      params.set("source", item.assetId);
      return `/create/${item.kind}?${params}`;
    }
    if (prompt.trim()) params.set("prompt", prompt.trim());
    if (item.model) params.set("model", item.model);
    if (item.aspect) params.set("aspect", aspectLabel(item.aspect));
    if (item.kind === "video" && item.duration && /^\d+:\d{2}$/.test(item.duration)) {
      const [minutes, seconds] = item.duration.split(":");
      params.set("duration", String(Number(minutes) * 60 + Number(seconds)));
    }
  }
  return `/create/${item.kind}?${params}`;
}
