"use client";

import { STUDIO_TASKS } from "../constants";
import { studioPath } from "@/components/studio/studio-path";
import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSetAtom } from "jotai";
import { NAVIGATION_START_EVENT } from "@/components/navigation-progress/constants";
import type { MediaItem } from "@/lib/media/types";
import type { GenerationMode, ModelOption, ModelInputKind } from "@/lib/catalog/types";
import { supportsModelTask, aspectRatiosFor, durationsFor, resolutionsFor } from "@/lib/catalog/options";
import {
  aspectRatioAtom,
  attachmentAtom,
  durationAtom,
  inputsAtom,
  modeAtom,
  consentAtom,
  homeAttachmentsAtom,
  homePromptAtom,
  promptAtom,
  resolutionAtom,
  taskAtom,
} from "@/lib/generations/draft";
import { useSelectedModel } from "@/components/studio/hooks/use-selected-model";
import { useLoginDraft } from "@/components/studio/hooks/use-login-draft";
import { previewTabAtom } from "@/components/studio/state";
import { studioTaskFor } from "../studio-selection";
import { taskForAttachment, inputSlotsForTask } from "@/components/studio/utils";
import { useSharedState } from "@/hooks/use-shared-state";
import { COMPOSER_COPY } from "./constants";

function plan(model: ModelOption | null | undefined, mode: GenerationMode, kind: ModelInputKind, count: number) {
  const preferred = model && taskForAttachment(model, mode, kind);
  if (!model || !preferred) return { task: null, roles: [] };
  const rolesFor = (task: typeof preferred) =>
    inputSlotsForTask(model, task)
      .filter((slot) => slot.kind === kind)
      .flatMap((slot) => Array.from({ length: slot.max }, () => slot.role));
  const roles = rolesFor(preferred);
  if (
    kind === "image" &&
    mode === "video" &&
    preferred === "image_to_video" &&
    supportsModelTask(model, "first_last_frame")
  ) {
    const pair = rolesFor("first_last_frame");
    if (pair.length > roles.length)
      return { task: count > roles.length ? ("first_last_frame" as const) : preferred, roles: pair };
  }
  return { task: preferred, roles };
}
export function usePromptComposer(catalog: readonly ModelOption[]) {
  // Upscale only accepts an image, so it belongs in Studio's dedicated tool.
  const models = useMemo(
    () => catalog.filter((model) => !model.capabilities.tasks.every((task) => task === "upscale")),
    [catalog],
  );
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
  const [attachments, setAttachments] = useSharedState(homeAttachmentsAtom);
  const { activeModels, selectedModel, setModel: setSelectedModel } = useSelectedModel(mode, models);
  const kind = attachments[0]?.kind;
  const { task: attachmentTask, roles } = kind
    ? plan(selectedModel, mode, kind, attachments.length)
    : { task: null, roles: [] };
  const inputs = attachments.flatMap((asset, i) => (roles[i] ? [{ assetId: asset.id, role: roles[i] }] : []));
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
  const attachmentKinds =
    selectedModel?.capabilities.inputs.filter(
      (k) => (!kind || k === kind) && taskForAttachment(selectedModel, mode, k),
    ) ?? [];
  const max = kind
    ? roles.length
    : Math.max(0, ...attachmentKinds.map((k) => plan(selectedModel, mode, k, 0).roles.length));
  function addAttachment(asset: MediaItem, name?: string) {
    setAttachments((current) => {
      const limit = plan(selectedModel, mode, asset.kind, current.length + 1).roles.length;
      if (current.length >= limit || current.some((a) => a.id === asset.id || a.kind !== asset.kind)) return current;
      return [...current, name ? { ...asset, title: name } : asset];
    });
  }
  function removeAttachment(id: string) {
    setAttachments((current) => current.filter((a) => a.id !== id));
  }
  function setModel(id: string | null) {
    setSelectedModel(id);
    const model = activeModels.find((m) => m.id === id) ?? activeModels[0];
    if (kind) setAttachments(attachments.slice(0, plan(model, mode, kind, attachments.length).roles.length));
  }
  const switchMode = (next: GenerationMode) => {
    setMode(next);
    setModel(null);
    setAttachments([]);
  };

  const submit = () => {
    const params = new URLSearchParams();
    const task =
      studioTaskFor(mode, attachmentTask) ??
      (selectedModel && STUDIO_TASKS[mode].find((tab) => supportsModelTask(selectedModel, tab.task))?.task);
    if (attachments.length !== inputs.length) {
      return;
    }

    if (selectedModel) params.set("model", selectedModel.slug);
    transferPrompt(prompt);
    transferAttachment(null);
    setAttachments([]);
    setConsent(false);
    setPrompt("");
    setTask(task ?? null);
    setPreviewTab("guide");
    setInputs(inputs);
    window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
    router.push(studioPath(mode, task, params));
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
    limitFor: (inputKind: ModelInputKind) => plan(selectedModel, mode, inputKind, attachments.length + 1).roles.length,
    attachments,
    addAttachment,
    removeAttachment,
    max,
    inputs,
    attachmentTask,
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
