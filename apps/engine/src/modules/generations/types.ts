import type { GenerationSettings } from "@aquile/contracts/generations";
export type { GenerationSettings } from "@aquile/contracts/generations";
import type { GenerationMode } from "@/modules/catalog";
import type { AssetView } from "@/modules/media";
import type { Quote } from "@/modules/pricing";
import type { PageQuery } from "@/shared/types";
import type { GENERATION_KINDS, GENERATION_STATUS } from "./constants";

export type GenerationKind = (typeof GENERATION_KINDS)[number];

export type GenerationStatus = (typeof GENERATION_STATUS)[keyof typeof GENERATION_STATUS];

export type TerminalStatus = Extract<GenerationStatus, "succeeded" | "failed">;

export type GenerationListStatus = GenerationStatus | "active";

export interface GenerationListQuery extends PageQuery {
  ids?: string[];
  status: GenerationListStatus | null;
  mode: GenerationMode | null;
}

/** An uploaded asset the generation starts from, and the part it plays, such as `subject`. */
export interface GenerationInput {
  assetId: string;
  role: string;
}

export interface CreateGenerationRequest {
  kind: GenerationKind;
  maxPriceMicros?: number;
  prompt: string | null;
  modelId: string;
  settings: GenerationSettings;
  inputs: GenerationInput[];
}

export interface Generation {
  id: string;
  userId: string;
  idempotencyKey: string;
  requestHash?: string | null;
  kind: GenerationKind;
  prompt: string | null;
  modelId: string;
  settings: GenerationSettings;
  inputs: GenerationInput[];
  quote: Quote;
  status: GenerationStatus;
  failureCode: string | null;
  outputAssetId: string | null;
  attempts: number;
  providerSubmitted?: boolean;
  reconcileAfter?: string | null;
  runAfter: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface GenerationRow {
  id: string;
  user_id: string;
  idempotency_key: string;
  request_hash?: string | null;
  kind: GenerationKind;
  prompt: string | null;
  model_id: string;
  settings: GenerationSettings;
  inputs: GenerationInput[];
  quote: Quote;
  status: GenerationStatus;
  failure_code: string | null;
  output_asset_id: string | null;
  attempts: number;
  provider_submitted: boolean;
  reconcile_after: Date | string | null;
  run_after: Date | string | null;
  created_at: Date | string;
  completed_at: Date | string | null;
}

export type NewGeneration = Pick<
  Generation,
  "requestHash" | "id" | "userId" | "idempotencyKey" | "kind" | "prompt" | "modelId" | "settings" | "inputs" | "quote"
>;

export interface Outcome {
  status: TerminalStatus;
  failureCode: string | null;
  outputAssetId: string | null;
}

/** A generation input as the API returns it, with a URL while the asset is ready. */
export interface GenerationInputView extends GenerationInput {
  url: string | null;
  kind: AssetView["kind"] | null;
}

/** A generation as the API returns it; the price is the accepted quote, never recalculated. */
export interface GenerationView {
  id: string;
  kind: GenerationKind;
  status: GenerationStatus;
  prompt: string | null;
  modelId: string;
  settings: GenerationSettings;
  inputs: GenerationInputView[];
  priceMicros: number;
  currency: Quote["currency"];
  output: AssetView | null;
  outputAssetId: string | null;
  failureCode: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface GenerationPage {
  generations: GenerationView[];
  nextCursor: string | null;
  total: number;
}

/** Delivered at least once after settlement. Consumers deduplicate by generation and outcome. */
export interface GenerationFinished {
  generationId: string;
  userId: string;
  status: TerminalStatus;
  failureCode: string | null;
}
