import type { GenerationMode, GenerationTask } from "./catalog";

export interface GenerationSettings {
  mode: GenerationMode;
  resolution: string;
  aspectRatio: string;
  durationSeconds: number | null;
  audio: boolean;
  task: GenerationTask | null;
}
