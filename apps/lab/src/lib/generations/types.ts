import type { PendingGeneration } from "@aquile/contracts/generations";
import type { GenerationSettings as GenerationSettingInput } from "@aquile/contracts/generations";
export type { GenerationSettings as GenerationSettingInput } from "@aquile/contracts/generations";
import type { MediaItem, MediaKind, MediaOrigin } from "@/lib/media/types";
import type { InputRole } from "@/lib/catalog/types";

/** A reference chosen in the home composer, waiting for the studio to attach it. */
export type ComposerAttachment = {
  name: string;
  asset?: MediaItem;
};

export type GenerationInputRef = {
  assetId: string;
  role: InputRole;
};

export type EngineGenerationStatus = "queued" | "running" | "succeeded" | "failed";

/** Fields shared by all generation responses. */
export type EngineGeneration = {
  id: string;
  status: EngineGenerationStatus;
  priceMicros: number;
  currency: string;
  outputAssetId: string | null;
  failureCode: string | null;
  createdAt: string;
  completedAt: string | null;
};

export type EngineAssetView = {
  id: string;
  kind: MediaKind;
  origin: MediaOrigin;
  contentType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  durationMs: number | null;
  aspectRatio: string | null;
  createdAt: string;
  url: string | null;
  urlExpiresAt: string | null;
  status: string;
};

/** Both create (including an idempotent replay) and reads return the full view. */
export type EngineGenerationView = EngineGeneration & {
  prompt: string | null;
  modelId: string;
  settings: GenerationSettingInput;
  inputs: { assetId: string; role: string; url: string | null; kind: MediaKind | null }[];
  output: EngineAssetView | null;
};

export type GenerationResponse = {
  generation: EngineGenerationView;
};

export type StatusPage = {
  generations: (EngineGenerationView | PendingGeneration)[];
  nextCursor: string | null;
  total: number;
};
export type StatusResult = GetGenerationsResult<EngineGenerationView | PendingGeneration>;
export type GetGenerationsResult<T = EngineGenerationView> =
  | { ok: true; generations: T[]; nextCursor: string | null; total: number }
  | { ok: false; status: number; message: string };

export type DeleteGenerationResult = { ok: true } | { ok: false; status: number; message: string };
