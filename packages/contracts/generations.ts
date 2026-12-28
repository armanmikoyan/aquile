import type { GenerationMode, GenerationTask } from "./catalog";

export interface GenerationSettings {
  mode: GenerationMode;
  resolution: string;
  outputFormat?: "PNG" | "JPG" | "WEBP";
  aspectRatio: string;
  durationSeconds: number | null;
  audio: boolean;
  task: GenerationTask | null;
}

export interface GenerationHistory<T> {
  ownerId: string;
  generations: T[];
  nextCursor: string | null;
}

/** Status lookups return full media details only for finished jobs. */
export interface PendingGeneration {
  id: string;
  status: "queued" | "running";
}
