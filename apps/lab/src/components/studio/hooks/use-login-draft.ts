"use client";

import { useCallback, useEffect, useLayoutEffect } from "react";
import type { GenerationInputRef } from "@/lib/generations/types";
import { useStore } from "jotai";
import { useRouter } from "next/navigation";
import { useLoginHref, useSessionUser } from "@/components/auth/hooks";
import { NAVIGATION_START_EVENT } from "@/components/navigation-progress/constants";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import { studioTaskFor } from "../studio-selection";
import { createVideoSlots, inputSlotsForTask } from "../utils";
import { GENERATION_MODES, STUDIO_TASKS } from "../constants";
import {
  aspectRatioAtom,
  attachmentAtom,
  audioAtom,
  consentAtom,
  draftOwnerAtom,
  durationAtom,
  inputsAtom,
  modeAtom,
  homeAttachmentsAtom,
  homePromptAtom,
  promptAtom,
  resolutionAtom,
  selectedModelAtom,
  studioDraftAtom,
  taskAtom,
} from "@/lib/generations/draft";
import { syncStudioQuery } from "../studio-query";

import { saveLoginDraft, takeLoginDraft } from "@/lib/generations/login-draft";

/** Only a deliberate login handoff survives navigation. Never store a signed media URL. */
export function useLoginDraft(destination: GenerationMode | "home", models: readonly ModelOption[]) {
  const store = useStore();
  const router = useRouter();
  const loginHref = useLoginHref();
  const { user, loading } = useSessionUser();
  const owner = user?.id ?? null;

  useLayoutEffect(() => {
    if (loading) return;
    const previous = store.get(draftOwnerAtom);
    if (previous && previous !== owner) {
      store.set(promptAtom, "");
      store.set(homePromptAtom, "");
      store.set(homeAttachmentsAtom, []);
      store.set(inputsAtom, []);
      store.set(attachmentAtom, null);
      store.set(consentAtom, false);
    }
    store.set(draftOwnerAtom, owner);
  }, [loading, owner, store]);

  useEffect(() => {
    if (loading || !models.length) return;
    const saved = takeLoginDraft(destination, owner);
    if (!saved) return;
    const mode: GenerationMode = saved.mode;
    if (!GENERATION_MODES.includes(mode) || (destination !== "home" && mode !== destination)) return;
    const model = models.find((item) => item.id === saved.modelId && item.capabilities.modes.includes(mode));
    if (!model || typeof saved.prompt !== "string") return;

    const caps = model.capabilities;
    store.set(modeAtom, mode);
    store.set(selectedModelAtom, model.id);
    store.set(destination === "home" ? homePromptAtom : promptAtom, saved.prompt);
    if (caps.aspectRatios.includes(saved.aspect)) store.set(aspectRatioAtom, saved.aspect);
    if (caps.resolutions.includes(saved.resolution)) store.set(resolutionAtom, saved.resolution);
    if (caps.durationsSeconds.includes(saved.duration)) store.set(durationAtom, saved.duration);
    store.set(audioAtom, caps.audio && saved.audio === true);
    if (destination === "home") return;
    const tool = studioTaskFor(mode, saved.task);
    const task = STUDIO_TASKS[mode].find((tab) => tab.task === tool && caps.tasks.includes(tab.task))?.task;
    if (!task) return;
    store.set(taskAtom, task);
    const slots = task === "text_to_video" ? createVideoSlots(model, []) : inputSlotsForTask(model, task);
    const roles = slots.map((slot) => slot.role);
    if (Array.isArray(saved.inputs)) {
      store.set(
        inputsAtom,
        saved.inputs.flatMap((input: GenerationInputRef) =>
          typeof input?.assetId === "string" && roles.includes(input.role)
            ? [{ assetId: input.assetId, role: input.role }]
            : [],
        ),
      );
    }
    const syncResolution = new URLSearchParams(window.location.search).has("resolution")
      ? caps.resolutions.includes(saved.resolution)
        ? saved.resolution
        : null
      : undefined;
    syncStudioQuery(mode, task, model.slug, syncResolution);
  }, [destination, loading, models, owner, store]);

  const signIn = useCallback(() => {
    const mode = destination === "home" ? store.get(modeAtom) : destination;
    const draft = store.get(studioDraftAtom);
    const available = models.filter((model) => model.capabilities.modes.includes(mode));
    const modelId = available.find((model) => model.id === draft.modelId)?.id ?? available[0]?.id;
    saveLoginDraft({
      ...draft,
      ...(destination === "home" ? { prompt: store.get(homePromptAtom), inputs: [] } : {}),
      modelId,
      destination,
      mode,
      owner,
    });
    window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
    router.push(loginHref);
  }, [destination, loginHref, models, owner, router, store]);

  return { signIn, user, loading };
}
