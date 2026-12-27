import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import type { usePromptComposer } from "./hooks";

export type PromptComposerState = ReturnType<typeof usePromptComposer>;

export type PromptComposerProps = {
  className?: string;
  models?: ModelOption[];
};

export type ComposerProps = {
  composer: PromptComposerState;
};

export type ComposerModeSwitchProps = {
  mode: GenerationMode;
  onSwitch: (mode: GenerationMode) => void;
};
