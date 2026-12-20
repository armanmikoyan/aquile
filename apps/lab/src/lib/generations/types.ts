import type { GenerationSettings as GenerationSettingInput } from "@aquile/contracts/generations";
export type { GenerationSettings as GenerationSettingInput } from "@aquile/contracts/generations";
import type { MediaKind, MediaOrigin } from "@/lib/media/types";
import type { InputRole } from "@/lib/catalog/types";

export type GenerationInputRef = {
  assetId: string;
  role: InputRole;
};

export type EngineGenerationStatus = "queued" | "running" | "succeeded" | "failed";

/** The accepted generation as `POST /api/v1/generations` returns it. */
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
  favorite?: boolean;
  createdAt: string;
  url: string | null;
  urlExpiresAt: string | null;
  status: string;
};

/** The generation as `GET /api/v1/generations/:id` returns it, with signed output. */
export type EngineGenerationView = EngineGeneration & {
  prompt: string | null;
  modelId: string;
  settings: GenerationSettingInput;
  inputs: { assetId: string; role: string; url: string | null; kind: MediaKind | null }[];
  output: EngineAssetView | null;
};

export type GenerationResponse = {
  generation: EngineGeneration;
};

export type GetGenerationsResult =
  | { ok: true; generations: EngineGenerationView[]; nextCursor: string | null; total: number }
  | { ok: false; status: number; message: string };

export type DeleteGenerationResult = { ok: true } | { ok: false; status: number; message: string };

export type EngineGenerationPage = {
  generations: EngineGenerationView[];
  nextCursor: string | null;
  total: number;
};
