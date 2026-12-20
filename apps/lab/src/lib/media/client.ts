import type { GenerationMode, GetGenerationsResult } from "@/components/studio/types";
import type { MediaPageResult } from "./actions";

const pending = new Map<string, Promise<MediaPageResult | GetGenerationsResult>>();

function read<T extends MediaPageResult | GetGenerationsResult>(
  params: Record<string, string>,
  cursor?: string | null,
): Promise<T> {
  const query = new URLSearchParams(params);
  if (cursor) query.set("cursor", cursor);
  const url = `/api/studio?${query}`;
  const existing = pending.get(url);
  if (existing) return existing as Promise<T>;
  const request = fetch(url, { cache: "no-store" })
    .then(async (response) => {
      if (!response.headers.get("content-type")?.includes("application/json")) throw new Error("Unexpected response");
      return (await response.json()) as T;
    })
    .finally(() => pending.delete(url));
  pending.set(url, request);
  return request;
}
export function loadMediaPage({ cursor }: { cursor: string | null }) {
  return read<MediaPageResult>({ resource: "media" }, cursor);
}
export function loadFavoritePage(cursor: string | null) {
  return read<MediaPageResult>({ resource: "favorites" }, cursor);
}
export function getGenerations(mode: GenerationMode, cursor: string | null) {
  return read<GetGenerationsResult>({ resource: "history", mode }, cursor);
}
export async function getGenerationStatuses(ids: string[]): Promise<GetGenerationsResult> {
  const sorted = [...new Set(ids)].toSorted();
  const batches: Promise<GetGenerationsResult>[] = [];
  for (let i = 0; i < sorted.length; i += 20) {
    batches.push(read<GetGenerationsResult>({ resource: "status", ids: sorted.slice(i, i + 20).join(",") }));
  }
  const pages = await Promise.all(batches);
  const generations = [];
  for (const page of pages) {
    if (!page.ok) return page;
    generations.push(...page.generations);
  }
  return { ok: true, generations, nextCursor: null, total: generations.length };
}
