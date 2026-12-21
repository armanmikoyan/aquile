import type { AssetGeneration } from "@aquile/contracts/media";
import { STATUS_BATCH_SIZE } from "./constants";
import type { GetGenerationsResult, StatusResult } from "@/lib/generations/types";
import type { GenerationMode } from "@/lib/catalog/types";
import type { MediaPageResult } from "./actions";

type GenerationDetails = { generation: AssetGeneration | null };
type ReadResult = StatusResult | MediaPageResult | GetGenerationsResult | GenerationDetails;

const pending = new Map<string, Promise<ReadResult>>();

function read<T extends ReadResult>(path: string, params: Record<string, string>, cursor?: string | null): Promise<T> {
  const query = new URLSearchParams(params);
  if (cursor) query.set("cursor", cursor);

  const url = `/api/${path}${query.size ? "?" + query : ""}`;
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
  return read<MediaPageResult>("media", {}, cursor);
}

export function loadFavoritePage(cursor: string | null) {
  return read<MediaPageResult>("favorites", {}, cursor);
}

export function getGenerations(mode: GenerationMode, cursor: string | null) {
  return read<GetGenerationsResult>("generations", { mode }, cursor);
}

export async function getGenerationStatuses(ids: string[]): Promise<StatusResult> {
  const sorted = [...new Set(ids)].toSorted();
  const batches: Promise<StatusResult>[] = [];

  for (let i = 0; i < sorted.length; i += STATUS_BATCH_SIZE) {
    batches.push(read<StatusResult>("generations", { ids: sorted.slice(i, i + STATUS_BATCH_SIZE).join(",") }));
  }

  const pages = await Promise.all(batches);
  const generations = [];

  for (const page of pages) {
    if (!page.ok) return page;
    generations.push(...page.generations);
  }

  return { ok: true, generations, nextCursor: null, total: generations.length };
}

export async function getAssetGeneration(assetId: string) {
  try {
    const result = await read<GenerationDetails>(`media/${encodeURIComponent(assetId)}/generation`, {});
    return result.generation ?? null;
  } catch {
    return null;
  }
}
