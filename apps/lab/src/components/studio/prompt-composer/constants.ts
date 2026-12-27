import type { GenerationMode } from "@/lib/catalog/types";

export const COMPOSER_PICKER_CLASS = "gap-1 max-lg:px-2 text-foreground/80";

export const COMPOSER_COPY = {
  promptLabel: "Describe your generation",
  modeLabels: {
    video: "Video",
    image: "Image",
    audio: "Audio",
  },
  aspectRatio: "Aspect ratio",
  resolution: "Resolution",
  duration: "Duration",
  modelLabels: {
    video: "Motion model",
    image: "Image model",
    audio: "Audio model",
  },
  compareModels: "Compare models and rates",
  noModels: "No models available",
  attach: {
    ariaLabel: "Attach reference",
    addReference: "Add reference",
    remove: "Remove attachment",
    wrongType: "That file type is not supported by this model.",
  },
  submit: "Continue to Studio",
  modeLabel: "Generation mode",
};

export const MODE_OPTIONS: { value: GenerationMode; label: string }[] = [
  { value: "image", label: COMPOSER_COPY.modeLabels.image },
  { value: "video", label: COMPOSER_COPY.modeLabels.video },
  { value: "audio", label: COMPOSER_COPY.modeLabels.audio },
];
