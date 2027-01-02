import type { MediaKind } from "./media";
export type GenerationMode = MediaKind;
export type ModelInputKind = MediaKind;

/** What a generation does with its inputs, mirroring the engine's task names. */
export type GenerationTask =
  | "text_to_video"
  | "image_to_video"
  | "first_last_frame"
  | "video_to_video"
  | "extend_video"
  | "motion_control"
  | "lip_sync"
  | "video_to_audio"
  | "instrumental"
  | "change_background"
  | "restyle"
  | "replace_object"
  | "character_swap"
  | "reference_image"
  | "text_to_image"
  | "image_to_image"
  | "upscale"
  | "text_to_audio"
  | "text_to_speech"
  | "text_to_music";

export type InputRole = "first_frame" | "last_frame" | "reference_image" | "source_video" | "source_audio";

/** One file a task expects, such as a first frame or a source video. */
export interface InputSlot {
  role: InputRole;
  kind: ModelInputKind;
  /** Files required for the task to be valid. */
  min: number;
  /** Files the provider accepts at most. */
  max: number;
}

export interface ModelCapabilities {
  modes: GenerationMode[];
  inputs: ModelInputKind[];
  resolutions: string[];
  durationsSeconds: number[];
  aspectRatios: string[];
  /** When present, these narrow the model-wide choices to valid combinations. */
  aspectRatiosByResolution?: Record<string, string[]>;
  durationsByTask?: Partial<Record<GenerationTask, number[]>>;
  audio: boolean;
  tasks: GenerationTask[];
  inputSlots: InputSlot[];
  /** Optional image references alongside a source clip, with the editor's duration policy. */
  videoEditReferences?: "source" | "selectable";
}

export interface ModelVendor {
  id: string;
  name: string;
  logoUrl: string | null;
}
