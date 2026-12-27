import type { MediaItem } from "@/lib/media/types";
const MIME_TYPE = /^[\w.+-]+\/[\w.+-]+$/;
export function cleanPrompt(prompt: string): string {
  const trimmed = prompt.trim();

  return MIME_TYPE.test(trimmed) ? "" : prompt;
}
export function rebuildHref(item: MediaItem, prompt: string) {
  const params = new URLSearchParams();

  if (prompt.trim()) params.set("prompt", prompt.trim());

  const query = params.toString();

  return `/create/${item.kind}${query ? `?${query}` : ""}`;
}
