import type { GenerationMode, ModelInputKind, ModelCapabilities, ModelVendor } from "@aquile/contracts/catalog";

export type {
  GenerationMode,
  GenerationTask,
  ModelInputKind,
  ModelCapabilities,
  ModelVendor,
  InputRole,
  InputSlot,
} from "@aquile/contracts/catalog";

/** Public model representation served to clients. */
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

/** A supported settings pair and its exact provider dimensions. */
export interface SizePreset {
  resolution: string;
  aspectRatio: string;
  width: number;
  height: number;
}

/** Internal read model shared with sibling modules such as pricing and generation. */
export interface CatalogModelWithCost extends CatalogModel {
  presets?: readonly SizePreset[];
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
  size_presets: SizePreset[];
  resolutions: string[];
  durations_seconds: number[];
  aspect_ratios: string[];
  supports_audio: boolean;
  sort_order: number;
  active: boolean;
  provider_available: boolean;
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
  presets?: readonly SizePreset[];
  sortOrder?: number;
  /** Upstream availability only. Operator enablement is managed separately. */
  active?: boolean;
}

export interface ListModelsQuery {
  mode?: unknown;
}
