import { atom } from "jotai";
import type { ComposerAttachment, GenerationInputRef } from "@/lib/generations/types";
import type { GenerationMode, GenerationTask } from "@/lib/catalog/types";

export const modeAtom = atom<GenerationMode>("video");
export const taskAtom = atom<GenerationTask | null>(null);
export const homePromptAtom = atom("");
export const promptAtom = atom("");
export const selectedModelAtom = atom<string | null>(null);
export const aspectRatioAtom = atom("16:9");
export const durationAtom = atom(5);
export const resolutionAtom = atom("1080p");
export const audioAtom = atom(true);
export const inputsAtom = atom<GenerationInputRef[]>([]);
export const consentAtom = atom(false);
export const homeAttachmentsAtom = atom<import("@/lib/media/types").MediaItem[]>([]);
export const attachmentAtom = atom<ComposerAttachment | null>(null);
export const draftOwnerAtom = atom<string | null>(null);

/** One immutable snapshot for detecting edits while Generate is in flight. */
export const studioDraftAtom = atom((get) => ({
  prompt: get(promptAtom),
  modelId: get(selectedModelAtom),
  task: get(taskAtom),
  aspect: get(aspectRatioAtom),
  resolution: get(resolutionAtom),
  duration: get(durationAtom),
  audio: get(audioAtom),
  inputs: get(inputsAtom),
  consent: get(consentAtom),
}));
