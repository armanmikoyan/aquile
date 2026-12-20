import type { ReactNode } from "react";
import type { MediaItem, MediaKind, MediaOrigin } from "@/components/media-card/types";
import type { FieldProps } from "@/components/settings/types";
import type { useStudio } from "./hooks";
import type { IMAGE_TASK_GUIDES, StudioTaskTab } from "./constants";

export type GenerationMode = MediaKind;

export type StudioPreviewTab = "guide" | "generations";

/** What a generation does with its inputs, mirroring the engine's task names. */
export type GenerationTask =
  | "text_to_video"
  | "image_to_video"
  | "first_last_frame"
  | "video_to_video"
  | "reference_image"
  | "text_to_image"
  | "image_to_image"
  | "text_to_audio"
  | "text_to_speech"
  | "text_to_music";

export type InputRole = "first_frame" | "last_frame" | "reference_image" | "source_video";

export type InputSlot = {
  role: InputRole;
  kind: ModelInputKind;
  min: number;
  max: number;
};

export type AudioTake = {
  id: string;
  title: string;
  kind: "audio";
  poster: string;
  duration: string;
  createdAt: string;
};

export type StudioTake = MediaItem | AudioTake;

export type ModelInputKind = "image" | "video" | "audio";

export type PriceUnit = "per_second" | "per_image";

export type ModelCapabilities = {
  modes: GenerationMode[];
  inputs: ModelInputKind[];
  resolutions: string[];
  durationsSeconds: number[];
  aspectRatios: string[];
  audio: boolean;
  tasks: GenerationTask[];
  inputSlots: InputSlot[];
};

export type ModelVendor = {
  id: string;
  name: string;
  logoUrl: string | null;
};

/** One entry of the engine's offerings: a model a customer can use now, with its selling price. */
export type Offering = {
  model: {
    id: string;
    slug: string;
    name: string;
    summary: string;
    vendor: ModelVendor | null;
    capabilities: ModelCapabilities;
  };
  price: {
    unit: PriceUnit;
    unitPriceMicros: number;
    rules: {
      tiers: { minQuantity: number; unitPriceMicros: number }[];
      resolutionMultipliers: Record<string, number>;
      audioMultiplier: number;
      discountPercent: number;
    };
    example: { units: number; totalMicros: number };
    currency: string;
  };
};

/** From `minQuantity` outputs upward, each output costs `unitPrice` dollars. */
export type VolumeTier = {
  minQuantity: number;
  unitPrice: number;
};

export type OfferingsResponse = {
  offerings: Offering[];
};

export type QuoteRequest = {
  modelId: string;
  mode: GenerationMode;
  resolution: string;
  aspectRatio: string;
  durationSeconds: number | null;
  audio: boolean;
};

export type QuoteResponse = {
  quote: {
    totalMicros: number;
  };
};

export type ModelOption = {
  id: string;
  slug: string;
  displayName: string;
  summary: string;
  vendor: ModelVendor | null;
  capabilities: ModelCapabilities;
  /** Promotional label shown in the model picker ("New", "Top", "Hot"). */
  badge?: string;
  unit: PriceUnit;
  unitPrice: number;
  /** True when resolution or audio raise the price above `unitPrice`. */
  priceVaries: boolean;
  tiers: VolumeTier[];
  resolutionMultipliers: Record<string, number>;
  audioMultiplier: number;
  discountPercent: number;
  example: { units: number; total: number };
};

/** The last quoted total in dollars; `pending` while a newer quote is on its way. */
export type Quote = {
  total: number | null;
  pending: boolean;
};

export type StudioCostProps = {
  cost: Quote;
};

export type StudioDurationSliderProps = {
  options: number[];
  value: number;
  onValueChange: (seconds: number) => void;
  label: string;
  className?: string;
};

export type StudioDurationMenuProps = StudioDurationSliderProps & {
  /** Styling for the menu panel around the track. */
  contentClassName?: string;
  /** Whether the menu repeats the label above the track. */
  menuLabel?: boolean;
};

export type StudioWorkspaceProps = StudioProps & {
  models: ModelOption[];
  selectedModel: ModelOption;
};

export type StudioHeaderProps = {
  mode: GenerationMode;
};

export type StudioTaskTabsProps = StudioHeaderProps & {
  task?: GenerationTask | null;
  taskTabs?: readonly (StudioTaskTab & { enabled: boolean })[];
  onTaskChange?: (task: GenerationTask) => void;
};

export type StudioProps = {
  initialMode: GenerationMode;
  models?: ModelOption[];
  takes?: StudioTake[];
  presets?: MediaItem[];
  assets?: MediaItem[];
  favorites?: MediaItem[];
  initialAssetsCursor?: string | null;
  initialFavoritesCursor?: string | null;
  balance?: number;
  initialGenerations?: StudioRender[];
  initialGenerationsCursor?: string | null;
};

export type StudioState = ReturnType<typeof useStudio>;

export type StudioScopedProps = {
  studio: StudioState;
};

export type StudioPreviewProps = StudioScopedProps & {
  children?: ReactNode;
};

export type StudioFieldProps = Pick<FieldProps, "label" | "children"> & {
  icon?: ReactNode;
};

export type StudioSelectOption = {
  value: string;
  label: string;
  icon?: ReactNode;
  /** Full menu row; defaults to the icon, label and hint. */
  row?: ReactNode;
  hint?: ReactNode;
};

export type StudioSelectFieldProps = {
  label: string;
  icon?: ReactNode;
  value: string;
  options: StudioSelectOption[];
  onChange: (value: string) => void;
  contentClassName?: string;
};

/** The engine's setting shape for a generation. */
export type GenerationSettingInput = {
  mode: GenerationMode;
  resolution: string;
  aspectRatio: string;
  durationSeconds: number | null;
  audio: boolean;
  task: GenerationTask | null;
};

export type GenerationInputRef = {
  assetId: string;
  role: InputRole;
};

/** A reference chosen in the home composer, waiting for the studio to attach it. */
export type ComposerAttachment = {
  name: string;
  asset?: MediaItem;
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

export type SubmitGenerationInput = {
  idempotencyKey: string;
  prompt: string;
  modelId: string;
  settings: GenerationSettingInput;
  inputs: GenerationInputRef[];
};

export type SubmitGenerationResult =
  | { ok: true; generation: EngineGeneration }
  | { ok: false; status: number; message: string };

export type StudioRenderStatus = "submitting" | EngineGenerationStatus;

/** One take in the output workspace; settings are snapshotted when Generate is pressed. */
export type StudioRender = {
  id: string;
  generationId: string | null;
  prompt: string;
  modelId: string;
  modelName: string;
  settings: GenerationSettingInput;
  inputs: GenerationInputRef[];
  status: StudioRenderStatus;
  price: number;
  createdAt: string;
  output: MediaItem | null;
  failureCode: string | null;
};

/** What the generate button is doing, from pressed to accepted or rejected. */
export type StudioSubmission =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "accepted"; generation: EngineGeneration }
  | { status: "funds"; message: string }
  | { status: "signin" }
  | { status: "error"; message: string };

/** Fields that blocked the last Generate press; `version` restarts their shake. */
export type StudioValidation = {
  prompt: boolean;
  consent: boolean;
  inputs: InputRole[];
  version: number;
};

export type StudioImageGuideProps = { title: string; task: keyof typeof IMAGE_TASK_GUIDES };

export type GuideFrameProps = { frame: number; guide: (typeof IMAGE_TASK_GUIDES)[StudioImageGuideProps["task"]] };
export type StudioLibrary = Pick<
  StudioProps,
  "assets" | "favorites" | "initialAssetsCursor" | "initialFavoritesCursor"
>;
export type StudioRouteProps = {
  mode: GenerationMode;
  history: EngineGenerationView[];
  cursor: string | null;
  balance: number;
};
