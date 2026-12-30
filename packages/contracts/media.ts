export type MediaKind = "video" | "image" | "audio";

export interface AssetGenerationInput {
  assetId: string;
  role: string;
  kind: MediaKind | null;
  url?: string | null;
}

export interface AssetGeneration {
  task?: string | null;
  settings?: { task?: string };
  id: string;
  prompt: string | null;
  modelId: string;
  modelName?: string | null;
  inputs: AssetGenerationInput[];
}

export interface AssetPage<T> {
  ownerId: string;
  assets: T[];
  nextCursor: string | null;
}
