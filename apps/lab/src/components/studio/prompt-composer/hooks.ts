"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSetAtom } from "jotai";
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
  consentAtom,
  homeAttachmentAtom,
  homePromptAtom,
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

function defaultAttachmentKinds(mode: GenerationMode): ModelInputKind[] {
  if (mode === "video") return ["image", "video"];
  if (mode === "image") return ["image"];
  return [];
}

export function usePromptComposer(models: readonly ModelOption[]) {
  const router = useRouter();
  const { signIn, user, loading: sessionLoading } = useLoginDraft("home", models);
  const setInputs = useSetAtom(inputsAtom);
  const setTask = useSetAtom(taskAtom);
  const setPreviewTab = useSetAtom(previewTabAtom);
  const transferAttachment = useSetAtom(attachmentAtom);
  const setConsent = useSetAtom(consentAtom);
  const transferPrompt = useSetAtom(promptAtom);
  const [mode, setMode] = useSharedState(modeAtom);
  const [prompt, setPrompt] = useSharedState(homePromptAtom);
  const [aspect, setAspect] = useSharedState(aspectRatioAtom);
  const [duration, setDuration] = useSharedState(durationAtom);
  const [resolution, setResolution] = useSharedState(resolutionAtom);
  const [attachment, setAttachmentValue] = useSharedState(homeAttachmentAtom);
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
  const attachmentKinds = selectedModel
    ? selectedModel.capabilities.inputs.filter((kind) => taskForAttachment(selectedModel, mode, kind))
    : defaultAttachmentKinds(mode);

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

  const switchMode = (next: GenerationMode) => {
    setMode(next);
    setModel(null);
    setAttachment(null);
  };

  const submit = () => {
    const params = new URLSearchParams();
    const task = attachmentTask;
    if (attachment?.asset && !task) {
      setAttachError(COMPOSER_COPY.attach.wrongType);
      return;
    }
    if (task) params.set("task", task);
    if (selectedModel) params.set("model", selectedModel.slug);
    transferPrompt(prompt);
    transferAttachment(attachment);
    setAttachment(null);
    setConsent(false);
    setPrompt("");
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
    attachError,
    attachmentKinds,
    signIn,
    user,
    sessionLoading,
    activeModels,
    selectedModel,
    aspectOptions,
    durationOptions,

    switchMode,
    submit,
  };
}
