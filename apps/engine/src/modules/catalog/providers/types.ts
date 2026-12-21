import type { SizePreset } from "../types";

export interface ProviderSyncTarget {
  slug: string;
  name: string;
  summary: string;
  providerModelKey: string;
  providerCostMicros: number;
  active: boolean;
}

/** One provider input field, such as a first frame or source video. */
export interface ProviderInputSlot {
  role: string;
  kind: string;
  min: number;
  max: number;
}

/** Upstream capabilities as reported; the catalog keeps only values it recognises. */
export interface ProviderCapabilities {
  modes: string[];
  inputs: string[];
  presets?: SizePreset[];
  resolutions: string[];
  durationsSeconds: number[];
  aspectRatios: string[];
  audio: boolean;
  tasks: string[];
  inputSlots: ProviderInputSlot[];
}

export interface ProviderCost {
  micros: number;
  unit: string;
}

export interface ProviderVendor {
  id: string;
  name: string;
  logoUrl: string | null;
}

/** Upstream facts for one model; `null` keeps the catalog's current value. */
export interface ProviderSyncUpdate {
  providerModelKey: string;
  active: boolean;
  capabilities: ProviderCapabilities | null;
  cost: ProviderCost | null;
  vendor: ProviderVendor | null;
}

/** Adapter contract for syncing upstream model availability, capabilities and cost. */
export interface CatalogProviderAdapter {
  readonly provider: string;
  fetchModelUpdates(targets: readonly ProviderSyncTarget[]): Promise<ProviderSyncUpdate[]>;
}
