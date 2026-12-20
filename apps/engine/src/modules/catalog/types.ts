import type { GenerationMode, ModelInputKind, ModelCapabilities, ModelVendor } from "@aquile/contracts/catalog";
import type { PROVIDER_COST_UNITS } from "./constants";

export type {
  GenerationMode,
  GenerationTask,
  ModelInputKind,
  ModelCapabilities,
  ModelVendor,
  InputRole,
  InputSlot,
} from "@aquile/contracts/catalog";
export type ProviderCostUnit = (typeof PROVIDER_COST_UNITS)[number];

/** Public model representation served to clients (never exposes upstream provider costs). */
export interface CatalogModel {
  id: string;
  slug: string;
  name: string;
  summary: string;
  provider: string;
  providerModelKey: string;
  vendor: ModelVendor | null;
  capabilities: ModelCapabilities;
  active: boolean;
  updatedAt: string;
}

/** Internal read model shared with sibling modules such as pricing and generation. */
export interface CatalogModelWithCost extends CatalogModel {
  providerCostMicros: number;
  providerCostUnit: ProviderCostUnit;
}

export interface ModelRow {
  id: string;
  slug: string;
  name: string;
  summary: string;
  provider: string;
  provider_model_key: string;
  vendor_id: string | null;
  vendor_name: string | null;
  vendor_logo_url: string | null;
  supported_modes: string[];
  supported_inputs: string[];
  supported_tasks: string[] | null;
  input_slots: unknown;
  resolutions: string[];
  durations_seconds: number[];
  aspect_ratios: string[];
  supports_audio: boolean;
  provider_cost_micros: string | number;
  provider_cost_unit: string;
  sort_order: number;
  active: boolean;
  updated_at: string;
}

export interface GenerationSettingsInput {
  mode: GenerationMode;
  resolution: string;
  durationSeconds?: number | null;
  aspectRatio: string;
  audio?: boolean;
  task?: string | null;
  inputs?: ModelInputKind[];
}

export type CapabilityValidationResult =
  | { ok: true; model: CatalogModel }
  | { ok: false; code: string; message: string };

export interface UpsertProviderModelInput {
  slug: string;
  name: string;
  summary?: string;
  provider: string;
  providerModelKey: string;
  vendor?: ModelVendor | null;
  capabilities: ModelCapabilities;
  providerCostMicros: number;
  providerCostUnit: ProviderCostUnit;
  sortOrder?: number;
  active?: boolean;
}

export interface ListModelsQuery {
  mode?: unknown;
}
