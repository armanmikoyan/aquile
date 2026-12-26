import type { GenerationMode } from "@/lib/catalog/types";

export const COMPOSER_PICKER_CLASS = "gap-1 max-lg:px-2 text-foreground/80";

export const PROMPT_IDEAS: Record<GenerationMode, readonly string[]> = {
  video: [
    "A slow dolly through a rain-soaked Tokyo alley, neon reflections, anamorphic lens, shallow depth of field.",
    "Fashion campaign on a salt flat at golden hour, yellow tailoring, slow camera push, 35mm film grain.",
    "An astronaut drifting through a violet nebula, volumetric light, IMAX cinematography, dust particles.",
    "Liquid chrome folding into a human face, macro lens, high contrast studio light, seamless loop.",
  ],
  image: [
    "An editorial portrait in cool blue light, direct gaze, subtle film grain, 85mm lens, shallow focus.",
    "Iridescent ceramic form floating in pastel haze, softbox lighting, product study, muted backdrop.",
    "A lone cabin beside an alpine lake, low clouds on the ridge, muted film stock, overcast light.",
    "Chrome and magenta liquid metal, high contrast studio light, abstract tabletop scene, glossy surface.",
  ],
  audio: [
    "A low synth drone with distant rain and a slow heartbeat, intimate and cinematic.",
    "Warm analog strings rising under a sparse piano motif, hopeful, 90 bpm.",
    "Close-mic narration, calm and measured, with a soft room tone and no music.",
    "Neon city ambience at night, wet asphalt, distant traffic, a passing train.",
  ],
};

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
    menuLabel: "Reference",
    upload: "Upload from device",
    paste: "Paste from clipboard",
    fromLibrary: "Choose from assets",
    uploadLibrary: "Choose from assets",
    remove: "Remove attachment",
    pastedName: "pasted-reference.png",
    uploading: "Uploading...",
    uploadFailed: "The reference could not be uploaded.",
    wrongType: "That file type is not supported by this model.",
    pasteUnavailable: "Clipboard access is unavailable in this browser.",
    pasteEmpty: "Copy an image or video first, then paste it here.",
    pasteFailed: "Could not read from the clipboard.",
    waitForUpload: "Wait for the reference to finish uploading.",
  },
  submit: "Continue to Studio",
  modeLabel: "Generation mode",
};

export const MODE_OPTIONS: { value: GenerationMode; label: string }[] = [
  { value: "image", label: COMPOSER_COPY.modeLabels.image },
  { value: "video", label: COMPOSER_COPY.modeLabels.video },
  { value: "audio", label: COMPOSER_COPY.modeLabels.audio },
];

export const MOBILE_VIDEO_IDEAS = [
  "A slow dolly through a neon-lit Tokyo alley in the rain.",
  "A fashion shoot on a salt flat at golden hour.",
  "An astronaut drifting through a violet nebula.",
  "Liquid chrome folds into a face under studio lights.",
] as const;
