import { atom } from "jotai";
import type { ComposerAttachment, GenerationInputRef, GenerationMode, GenerationTask, StudioPreviewTab } from "./types";

export const modeAtom = atom<GenerationMode>("video");
export const taskAtom = atom<GenerationTask | null>(null);
export const promptAtom = atom("");
export const selectedModelAtom = atom<string | null>(null);
export const aspectRatioAtom = atom("16:9");
export const durationAtom = atom(5);
export const resolutionAtom = atom("1080p");
export const audioAtom = atom(true);
export const inputsAtom = atom<GenerationInputRef[]>([]);
export const consentAtom = atom(false);
export const attachmentAtom = atom<ComposerAttachment | null>(null);
export const previewTabAtom = atom<StudioPreviewTab>("guide");
