import type { GenerationTask, SizePreset } from "@/modules/catalog";
import type { OutputFile } from "@/modules/media";

/** An input the provider can fetch now, with the part it plays, such as `subject`. */
export interface ProviderInput {
  assetId: string;
  role: string;
  url: string;
}

/** What a provider needs to render one generation, resolved at run time. */
export interface ProviderJob {
  generationId: string;
  /** A previous attempt may have submitted this generation; only retrieve its result. */
  resumeTask?: boolean;
  onCost?: (micros: number) => void;
  submittedAt?: string;
  /** Persist the submission checkpoint before sending a paid inference request. */
  onSubmitting?: () => Promise<void>;
  modelId: string;
  providerModelKey: string;
  presets?: readonly SizePreset[];
  prompt: string | null;
  settings: {
    mode: string;
    resolution: string;
    voice?: string;
    lyrics?: string;
    orientation?: "video" | "image";
    keepOriginalSound?: boolean;
    outputFormat?: "PNG" | "JPG" | "WEBP";
    aspectRatio: string;
    durationSeconds: number | null;
    audio: boolean;
    task: GenerationTask | null;
  };
  inputs: ProviderInput[];
}

/** The file a provider rendered, or why it could not; a retryable failure is tried again. */
export type ProviderResult = { ok: true; output: OutputFile } | { ok: false; code: string; retryable: boolean };

export interface GenerationProvider {
  name: string;
  run(job: ProviderJob): Promise<ProviderResult>;
}
