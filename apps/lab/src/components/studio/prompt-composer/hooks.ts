"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMobile } from "@/hooks/use-mobile";
import { useRouter } from "next/navigation";
import { useSetAtom } from "jotai";
import { uploadAssetFile } from "@/components/assets/upload";
import { NAVIGATION_START_EVENT } from "@/components/navigation-progress/constants";
import type { ComposerAttachment } from "@/lib/generations/types";
import type { GenerationMode, ModelOption, ModelInputKind } from "@/lib/catalog/types";
import { aspectRatiosFor, durationsFor, resolutionsFor } from "@/lib/catalog/options";
import {
  aspectRatioAtom,
  attachmentAtom,
  durationAtom,
  inputsAtom,
  modeAtom,
  promptAtom,
  resolutionAtom,
  taskAtom,
} from "@/lib/generations/draft";
import { useSelectedModel } from "@/components/studio/hooks/use-selected-model";
import { useLoginDraft } from "@/components/studio/hooks/use-login-draft";
import { previewTabAtom } from "@/components/studio/state";
import { taskForAttachment } from "@/components/studio/utils";
import { useSharedState } from "@/hooks/use-shared-state";
import { COMPOSER_COPY } from "./constants";
import type { TypingOptions } from "./types";

export function useTypingCycle(
  words: readonly string[],
  { typeSpeed = 24, deleteSpeed = 10, pauseDuration = 1200, enabled = true, paused = false }: TypingOptions = {},
) {
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!enabled || paused || words.length === 0) return;

    const word = words[wordIndex % words.length];
    let delay = isDeleting ? deleteSpeed : typeSpeed;

    if (!isDeleting && text === word) {
      delay = pauseDuration;
    }

    const timeout = setTimeout(() => {
      if (!isDeleting && text === word) {
        setIsDeleting(true);
        return;
      }

      if (isDeleting && text === "") {
        setIsDeleting(false);
        setWordIndex((index) => (index + 1) % words.length);
        return;
      }

      setText(word.slice(0, text.length + (isDeleting ? -1 : 1)));
    }, delay);

    return () => clearTimeout(timeout);
  }, [text, isDeleting, wordIndex, words, typeSpeed, deleteSpeed, pauseDuration, enabled, paused]);

  return text;
}

/**
 * True while the element is on screen in a visible tab. The typing hint ticks
 * every 10–24ms, so it must not keep committing renders nobody can see.
 */
export function useOnScreen<T extends Element>() {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onChange = () => setTabVisible(document.visibilityState !== "hidden");

    onChange();
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  return { ref, onScreen: inView && tabVisible };
}

const ACCEPT_BY_KIND: Record<ModelInputKind, string> = {
  image: "image/png,image/jpeg,image/webp",
  video: "video/mp4,video/quicktime,video/webm",
  audio: "audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/flac",
};

function defaultAttachmentKinds(mode: GenerationMode): ModelInputKind[] {
  if (mode === "video") return ["image", "video"];
  if (mode === "image") return ["image"];
  return [];
}

function fileKind(type: string): ModelInputKind | null {
  const prefix = type.split("/")[0];

  return prefix === "image" || prefix === "video" || prefix === "audio" ? prefix : null;
}

function pastedFileName(type: string): string {
  if (type === "image/png") return COMPOSER_COPY.attach.pastedName;

  const extension = type.split("/")[1]?.split("+")[0] ?? "bin";

  return `pasted-reference.${extension === "jpeg" ? "jpg" : extension}`;
}

export function usePromptComposer(models: readonly ModelOption[]) {
  const router = useRouter();
  const { signIn, user, loading: sessionLoading } = useLoginDraft("home", models);
  const setInputs = useSetAtom(inputsAtom);
  const setTask = useSetAtom(taskAtom);
  const setPreviewTab = useSetAtom(previewTabAtom);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachingRef = useRef(false);
  const [preferredMode, setMode] = useSharedState(modeAtom);
  const mode = useMobile() ? "video" : preferredMode;
  const [prompt, setPrompt] = useSharedState(promptAtom);
  const [aspect, setAspect] = useSharedState(aspectRatioAtom);
  const [duration, setDuration] = useSharedState(durationAtom);
  const [resolution, setResolution] = useSharedState(resolutionAtom);
  const [attachment, setAttachmentValue] = useSharedState(attachmentAtom);
  const [attaching, setAttaching] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);

  const { activeModels, selectedModel, setModel: setSelectedModel } = useSelectedModel(mode, models);
  const attachmentTask =
    selectedModel && attachment?.asset ? taskForAttachment(selectedModel, mode, attachment.asset.kind) : null;
  const aspectOptions = selectedModel ? aspectRatiosFor(selectedModel, resolution) : [];
  const durationOptions = selectedModel
    ? durationsFor(selectedModel, attachmentTask ?? (mode === "video" ? "text_to_video" : null))
    : [];
  const fallbackDuration = durationOptions.includes(duration) ? undefined : durationOptions[0];
  useEffect(() => {
    if (fallbackDuration !== undefined) setDuration(fallbackDuration);
  }, [fallbackDuration, setDuration]);
  const resolutionOptions = selectedModel ? resolutionsFor(selectedModel) : [];
  const modelLabel = selectedModel?.displayName ?? COMPOSER_COPY.noModels;
  const attachmentKinds = selectedModel?.capabilities.inputs ?? defaultAttachmentKinds(mode);
  const attachmentAccept = attachmentKinds.map((kind) => ACCEPT_BY_KIND[kind]).join(",");
  const canAttach = attachmentKinds.length > 0;

  const setAttachment = useCallback(
    (next: ComposerAttachment | null) => {
      setAttachError(null);
      setAttachmentValue(next);
    },
    [setAttachmentValue],
  );

  const setModel = useCallback(
    (id: string | null) => {
      setSelectedModel(id);

      const nextModel = (id ? activeModels.find((model) => model.id === id) : null) ?? activeModels[0] ?? null;
      const nextKinds = nextModel?.capabilities.inputs ?? defaultAttachmentKinds(mode);

      if (attachment?.asset && !nextKinds.includes(attachment.asset.kind)) setAttachment(null);
    },
    [activeModels, attachment, mode, setAttachment, setSelectedModel],
  );

  const attachFile = async (file: File) => {
    if (attachingRef.current || sessionLoading) return;

    if (!user) {
      signIn();
      return;
    }

    const kind = fileKind(file.type);

    if (!kind || !attachmentKinds.includes(kind)) {
      setAttachError(COMPOSER_COPY.attach.wrongType);
      return;
    }

    attachingRef.current = true;
    setAttaching(true);
    setAttachError(null);

    try {
      const result = await uploadAssetFile(file);

      if (result.ok) setAttachment({ name: file.name, asset: result.item });
      else setAttachError(result.message || COMPOSER_COPY.attach.uploadFailed);
    } catch {
      setAttachError(COMPOSER_COPY.attach.uploadFailed);
    } finally {
      attachingRef.current = false;
      setAttaching(false);
    }
  };

  const pasteAttachment = async () => {
    if (attachingRef.current || sessionLoading) return;

    if (!user) {
      signIn();
      return;
    }

    const clipboard = typeof navigator === "undefined" ? null : navigator.clipboard;

    if (!clipboard || typeof clipboard.read !== "function") {
      setAttachError(COMPOSER_COPY.attach.pasteUnavailable);
      return;
    }

    setAttachError(null);

    try {
      const items = await clipboard.read();

      for (const item of items) {
        const type = item.types.find((candidate) => {
          const kind = fileKind(candidate);

          return kind !== null && attachmentKinds.includes(kind);
        });

        if (!type) continue;

        const blob = await item.getType(type);

        await attachFile(new File([blob], pastedFileName(type), { type }));
        return;
      }

      setAttachError(COMPOSER_COPY.attach.pasteEmpty);
    } catch {
      setAttachError(COMPOSER_COPY.attach.pasteFailed);
    }
  };

  const switchMode = (next: GenerationMode) => {
    setMode(next);
    setModel(null);
    setAttachment(null);
  };

  const submit = () => {
    if (attachingRef.current) {
      setAttachError(COMPOSER_COPY.attach.waitForUpload);
      return;
    }

    const params = new URLSearchParams();
    const task = attachmentTask;
    if (attachment?.asset && !task) {
      setAttachError(COMPOSER_COPY.attach.wrongType);
      return;
    }
    if (task) params.set("task", task);
    if (selectedModel) params.set("model", selectedModel.slug);
    setTask(task ?? null);
    setPreviewTab("guide");
    setInputs([]);
    window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
    router.push(`/create/${mode}${params.size ? `?${params}` : ""}`);
  };

  return {
    mode,
    prompt,
    setPrompt,
    modelLabel,
    setModel,
    aspect,
    setAspect,
    duration,
    setDuration,
    resolution,
    setResolution,
    resolutionOptions,
    attachment,
    setAttachment,
    attaching,
    attachError,
    attachmentAccept,
    attachmentKinds,
    canAttach,
    attachFile,
    pasteAttachment,
    activeModels,
    selectedModel,
    aspectOptions,
    durationOptions,
    fileInputRef,
    switchMode,
    submit,
  };
}
