import type { ModelOption } from "@/lib/catalog/types";
import type { GenerationKind, ModelRow } from "./types";

export function isPaddleTransactionId(value: unknown): value is string {
  return typeof value === "string" && /^txn_[a-z0-9]{1,26}$/.test(value);
}

/** Whole example outputs the amount buys: clips of the example length for video, single images for image models. */
export function modelCapacity(model: ModelOption | undefined, amount: number) {
  const price = model?.example.total ?? 0;

  return price > 0 ? Math.floor(amount / price) : 0;
}

/** Video and image rows alternate, so the "All models" view mixes both kinds from the top. */
export function interleaveRows(videoModels: readonly ModelOption[], imageModels: readonly ModelOption[]): ModelRow[] {
  const rows: ModelRow[] = [];

  for (let index = 0; index < Math.max(videoModels.length, imageModels.length); index += 1) {
    const video = videoModels[index];
    const image = imageModels[index];

    if (video) rows.push({ kind: "video", model: video });
    if (image) rows.push({ kind: "image", model: image });
  }

  return rows;
}

export function rowsFor(rows: readonly ModelRow[], kind: GenerationKind | "all") {
  return kind === "all" ? [...rows] : rows.filter((row) => row.kind === kind);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function easeOut(t: number) {
  return 1 - (1 - t) ** 3;
}
