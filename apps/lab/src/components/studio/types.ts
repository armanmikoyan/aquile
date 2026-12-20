import type {
  GenerationSettingInput,
  GenerationInputRef,
  EngineGenerationStatus,
  EngineGeneration,
  EngineGenerationView,
} from "@/lib/generations/types";
import type { GenerationMode, GenerationTask, InputRole, StudioTake, ModelOption, Quote } from "@/lib/catalog/types";
import type { ReactNode } from "react";
import type { MediaItem } from "@/lib/media/types";
import type { FieldProps } from "@/components/settings/types";
import type { useStudio } from "./hooks/use-studio";
import type { StudioTaskTab } from "./constants";
import type { IMAGE_TASK_GUIDES } from "./guides/guide-constants";

export type StudioPreviewTab = "guide" | "generations";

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

/** A reference chosen in the home composer, waiting for the studio to attach it. */
export type ComposerAttachment = {
  name: string;
  asset?: MediaItem;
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
