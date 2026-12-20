"use client";

import { microsToUSD } from "@/lib/billing/money";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSetAtom } from "jotai";
import { useLoginHref, useSessionUser } from "@/components/auth/hooks";
import { useMediaPages } from "@/lib/media/use-media-pages";
import type { MediaItem } from "@/lib/media/types";
import type {
  StudioRender,
  StudioSubmission,
  StudioWorkspaceProps,
  StudioValidation,
  SubmitGenerationInput,
} from "../types";
import type { GenerationInputRef } from "@/lib/generations/types";
import type { GenerationTask, StudioTake } from "@/lib/catalog/types";
import { MAX_ACTIVE_RENDERS, STUDIO_COPY, STUDIO_TASKS, TASK_FIELDS } from "../constants";
import { submitGeneration } from "../actions";
import { attachmentAsset, availableTaskTabs, formatDuration, inputSlotsForTask, resolveGenerationTask } from "../utils";
import {
  aspectRatioLabel,
  aspectRatiosFor,
  durationsFor,
  resolutionsFor,
  supportsModelTask,
} from "@/lib/catalog/options";
import {
  aspectRatioAtom,
  attachmentAtom,
  audioAtom,
  consentAtom,
  durationAtom,
  inputsAtom,
  previewTabAtom,
  promptAtom,
  resolutionAtom,
  selectedModelAtom,
  taskAtom,
} from "../state";
import { useSharedState } from "@/hooks/use-shared-state";
import { useGenerationCost } from "./use-generation-cost";
import { syncStudioQuery } from "../studio-query";
import { useStudioHistory } from "./use-studio-history";
import { useGenerationPolling } from "./use-generation-polling";

const EMPTY_MEDIA: MediaItem[] = [];
const EMPTY_RENDERS: StudioRender[] = [];
const EMPTY_TAKES: StudioTake[] = [];

export function useStudio({
  initialMode,
  models: activeModels,
  selectedModel,
  takes = EMPTY_TAKES,
  presets = EMPTY_MEDIA,
  assets: initialAssets = EMPTY_MEDIA,
  favorites: initialFavorites = EMPTY_MEDIA,
  balance: credits = 0,
  initialGenerations = EMPTY_RENDERS,
  initialGenerationsCursor = null,
  initialAssetsCursor = null,
  initialFavoritesCursor = null,
}: StudioWorkspaceProps) {
  const router = useRouter();
  const loginHref = useLoginHref();
  const { user: signedInUser, loading: sessionLoading } = useSessionUser();
  const [task, setTaskValue] = useSharedState(taskAtom);
  const [prompt, setPrompt] = useSharedState(promptAtom);
  const [, setModel] = useSharedState(selectedModelAtom);
  const [aspect, setAspect] = useSharedState(aspectRatioAtom);
  const [duration, setDuration] = useSharedState(durationAtom);
  const [resolution, setResolution] = useSharedState(resolutionAtom);
  const [audio, setAudio] = useSharedState(audioAtom);
  const safeAspect = aspect || selectedModel.capabilities.aspectRatios[0] || "1:1";
  const safeResolution = resolution || selectedModel.capabilities.resolutions[0] || "Original";
  const [inputRefs, setInputs] = useSharedState(inputsAtom);
  const [consent, setConsent] = useSharedState(consentAtom);
  const [submission, setSubmission] = useState<StudioSubmission>({ status: "idle" });
  const [validation, setValidation] = useState<StudioValidation>({
    prompt: false,
    consent: false,
    inputs: [],
    version: 0,
  });
  const idempotencyKey = useRef<string | null>(null);
  const [activeId, setActiveId] = useState("");
  const setPreviewTab = useSetAtom(previewTabAtom);
  const {
    renders,
    setRenders,
    activeRenderId,
    setActiveRenderId,
    historyCursor,
    loadingHistory,
    removeRender,
    loadMoreGenerations,
  } = useStudioHistory(initialMode, activeModels, initialGenerations, initialGenerationsCursor);
  const library = useMediaPages("assets", initialAssets, initialAssetsCursor);
  const liked = useMediaPages("favorites", initialFavorites, initialFavoritesCursor);
  const { items: assets, add: addAsset } = library;
  const taskTabs = useMemo(() => availableTaskTabs(initialMode, activeModels), [initialMode, activeModels]);

  useEffect(() => {
    setTaskValue((current) =>
      current && taskTabs.some((tab) => tab.task === current) ? current : (taskTabs[0]?.task ?? null),
    );
  }, [taskTabs, setTaskValue]);

  const setTask = useCallback(
    (next: GenerationTask | null) => {
      setTaskValue(next);
      setInputs([]);
      setConsent(false);
      setValidation({ prompt: false, consent: false, inputs: [], version: 0 });
      setActiveId("");
      setActiveRenderId("");

      if (!next) {
        syncStudioQuery(null, selectedModel.slug);
        return;
      }

      const fallback = activeModels.find((item) => supportsModelTask(item, next));
      const nextModel = fallback && !supportsModelTask(selectedModel, next) ? fallback : selectedModel;

      if (nextModel !== selectedModel) setModel(nextModel.id);
      syncStudioQuery(next, nextModel.slug);
    },
    [activeModels, selectedModel, setActiveRenderId, setConsent, setInputs, setModel, setTaskValue],
  );

  const resolvedTask = useMemo(() => {
    const preferred = task && taskTabs.some((tab) => tab.task === task) ? task : (taskTabs[0]?.task ?? null);

    if (!preferred || supportsModelTask(selectedModel, preferred)) return preferred;

    return taskTabs.find((tab) => supportsModelTask(selectedModel, tab.task))?.task ?? null;
  }, [selectedModel, task, taskTabs]);

  const changeModel = useCallback(
    (id: string) => {
      setModel(id);
      const model = activeModels.find((item) => item.id === id);
      if (model) syncStudioQuery(resolvedTask, model.slug);
    },
    [activeModels, resolvedTask, setModel],
  );

  const taskSlots = useMemo(() => {
    if (!resolvedTask) return [];

    const slots = inputSlotsForTask(selectedModel, resolvedTask);

    if (resolvedTask === "text_to_video" && supportsModelTask(selectedModel, "reference_image")) {
      const references = inputSlotsForTask(selectedModel, "reference_image").map((slot) => ({
        ...slot,
        min: 0,
      }));

      return [...slots, ...references.filter((slot) => !slots.some((existing) => existing.role === slot.role))];
    }

    return slots;
  }, [selectedModel, resolvedTask]);

  const inputs = useMemo(
    () => inputRefs.filter((input) => taskSlots.some((slot) => slot.role === input.role)),
    [inputRefs, taskSlots],
  );

  const taskFields = useMemo(
    () =>
      resolvedTask
        ? TASK_FIELDS[resolvedTask]
        : {
            prompt: true,
            inputs: false,
            aspect: initialMode !== "audio",
            duration: true,
            resolution: true,
            audio: false,
            consent: false,
          },
    [resolvedTask, initialMode],
  );

  const addInput = useCallback(
    (assetId: string, role: GenerationInputRef["role"]) => {
      setInputs((current) => {
        const slot = taskSlots.find((item) => item.role === role);

        if (!slot) return current;
        if (current.some((input) => input.assetId === assetId)) return current;

        const count = current.filter((input) => input.role === role).length;

        if (count >= slot.max) return current;

        return [...current, { assetId, role }];
      });
    },
    [setInputs, taskSlots],
  );

  const removeInput = useCallback(
    (assetId: string) => setInputs((current) => current.filter((input) => input.assetId !== assetId)),
    [setInputs],
  );

  const [attachment, setAttachment] = useSharedState(attachmentAtom);

  useEffect(() => {
    if (!attachment) return;

    const asset = attachment.asset ?? attachmentAsset(assets, attachment.name);
    const slot = asset ? taskSlots.find((item) => item.kind === asset.kind) : null;
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;

      if (asset && slot) {
        addAsset(asset);
        addInput(asset.id, slot.role);
      }
      setAttachment(null);
    });

    return () => {
      cancelled = true;
    };
  }, [attachment, assets, taskSlots, addAsset, addInput, setAttachment]);

  const resetSubmission = useCallback(() => {
    setSubmission({ status: "idle" });
    setValidation({ prompt: false, consent: false, inputs: [], version: 0 });
  }, []);

  const selectTake = useCallback(
    (id: string) => {
      setActiveId(id);
      setActiveRenderId("");
      setPreviewTab("generations");
    },
    [setPreviewTab, setActiveRenderId],
  );

  const selectRender = useCallback(
    (id: string) => {
      setActiveRenderId(id);
      setActiveId("");
      setPreviewTab("generations");
    },
    [setPreviewTab, setActiveRenderId],
  );

  const reuseRender = useCallback(
    (render: StudioRender) => {
      setPrompt(render.prompt);
      setModel(render.modelId);
      setTaskValue(render.settings.task);
      setAspect(render.settings.aspectRatio || "1:1");
      setResolution(render.settings.resolution);
      if (render.settings.durationSeconds !== null) setDuration(render.settings.durationSeconds);
      setAudio(render.settings.audio);
      setInputs(render.inputs);
      setValidation({ prompt: false, consent: false, inputs: [], version: 0 });
      setActiveId("");
      setActiveRenderId("");
      setPreviewTab("guide");
      const model = activeModels.find((item) => item.id === render.modelId) ?? selectedModel;
      syncStudioQuery(render.settings.task, model.slug);
    },
    [
      activeModels,
      selectedModel,
      setActiveRenderId,
      setAudio,
      setAspect,
      setDuration,
      setInputs,
      setModel,
      setPreviewTab,
      setPrompt,
      setResolution,
      setTaskValue,
    ],
  );

  const selectedRender = renders.find((item) => item.id === activeRenderId) ?? null;
  const activeRender = selectedRender ?? (activeId ? null : (renders[0] ?? null));
  const activeRenderCount = renders.filter(
    (item) => item.status === "submitting" || item.status === "queued" || item.status === "running",
  ).length;

  const cost = useGenerationCost(selectedModel);

  const submit = useCallback(async () => {
    if (submission.status === "submitting" || activeRenderCount >= MAX_ACTIVE_RENDERS) return;

    if (sessionLoading) return;

    if (!signedInUser) {
      router.push(loginHref);
      return;
    }

    const text = prompt.trim();
    const missingInputs = taskSlots
      .filter((slot) => inputs.filter((input) => input.role === slot.role).length < slot.min)
      .map((slot) => slot.role);
    const promptMissing = taskFields.prompt && !text && inputs.length === 0;
    const consentMissing = taskFields.consent && !consent;

    if (promptMissing || missingInputs.length > 0 || consentMissing) {
      setValidation((current) => ({
        prompt: promptMissing,
        consent: consentMissing,
        inputs: missingInputs,
        version: current.version + 1,
      }));
      return;
    }

    setValidation({ prompt: false, consent: false, inputs: [], version: 0 });
    setActiveId("");

    if (cost.total !== null && credits < cost.total) {
      setSubmission({ status: "funds", message: STUDIO_COPY.queue.fundsBody });
      return;
    }

    setPreviewTab("generations");

    const settings: SubmitGenerationInput["settings"] = {
      mode: initialMode,
      resolution: safeResolution,
      aspectRatio: safeAspect,
      durationSeconds:
        initialMode === "image" || (initialMode === "audio" && selectedModel.capabilities.durationsSeconds.length === 0)
          ? null
          : duration,
      audio,
      task: resolvedTask ? resolveGenerationTask(resolvedTask, inputs) : null,
    };
    const key = idempotencyKey.current ?? crypto.randomUUID();
    const localId = crypto.randomUUID();
    idempotencyKey.current = key;

    const render: StudioRender = {
      id: localId,
      generationId: null,
      prompt: text,
      modelId: selectedModel.id,
      modelName: selectedModel.displayName,
      settings,
      inputs,
      status: "submitting",
      price: cost.total ?? 0,
      createdAt: new Date().toISOString(),
      output: null,
      failureCode: null,
    };

    setSubmission({ status: "submitting" });
    setRenders((current) => [render, ...current]);
    setActiveRenderId(localId);

    const input: SubmitGenerationInput = {
      idempotencyKey: key,
      prompt: text,
      modelId: selectedModel.id,
      settings,
      inputs,
    };

    try {
      const result = await submitGeneration(input);

      if (result.ok) {
        idempotencyKey.current = null;
        setRenders((current) =>
          current.map((item) =>
            item.id === localId
              ? {
                  ...item,
                  id: result.generation.id,
                  generationId: result.generation.id,
                  status: result.generation.status,
                  price: microsToUSD(result.generation.priceMicros),
                  failureCode: result.generation.failureCode,
                }
              : item,
          ),
        );
        setActiveRenderId((current) => (current === localId ? result.generation.id : current));
        setPrompt("");
        setInputs([]);
        setValidation({ prompt: false, consent: false, inputs: [], version: 0 });
        setSubmission({ status: "accepted", generation: result.generation });
        return;
      }

      setRenders((current) => current.filter((item) => item.id !== localId));
      setActiveRenderId((current) => (current === localId ? "" : current));

      if (result.status === 401) {
        idempotencyKey.current = null;
        router.push(loginHref);
        return;
      }

      if (result.status === 402) {
        idempotencyKey.current = null;
        setSubmission({ status: "funds", message: result.message });
        return;
      }

      if (result.status === 400 || result.status === 422) idempotencyKey.current = null;

      const message = /is not supported by/i.test(result.message) ? STUDIO_COPY.queue.errorBody : result.message;

      setSubmission({ status: "error", message });
    } catch (error) {
      setRenders((current) => current.filter((item) => item.id !== localId));
      setActiveRenderId((current) => (current === localId ? "" : current));
      setSubmission({ status: "error", message: error instanceof Error ? error.message : String(error) });
    }
  }, [
    setRenders,
    setActiveRenderId,
    submission.status,
    activeRenderCount,
    prompt,
    initialMode,
    selectedModel,
    safeResolution,
    safeAspect,
    duration,
    audio,
    resolvedTask,
    taskSlots,
    taskFields,
    inputs,
    consent,
    cost.total,
    credits,
    loginHref,
    router,
    sessionLoading,
    setPrompt,
    setInputs,
    signedInUser,
    setPreviewTab,
  ]);

  useGenerationPolling(renders, setRenders);
  const active = takes.find((item) => item.id === activeId) ?? null;
  const isVideo = initialMode === "video";
  const isAudio = initialMode === "audio";
  const vertical = safeAspect === "9:16" || safeAspect === "3:4";
  const cinema = safeAspect === "21:9";
  const cssAspect = safeAspect.replace(":", " / ");

  return {
    prompt,
    setPrompt,
    setModel: changeModel,
    task: resolvedTask,
    setTask,
    taskTabs,
    taskSlots,
    taskFields,
    taskLabel:
      taskTabs.find((tab) => tab.task === resolvedTask)?.label ??
      STUDIO_TASKS[initialMode].find((tab) => tab.task === resolvedTask)?.label,
    inputs,
    assets,
    favorites: liked.items,
    hasMoreAssets: Boolean(library.cursor),
    loadingAssets: library.loading,
    loadMoreAssets: library.loadMore,
    hasMoreFavorites: Boolean(liked.cursor),
    loadingFavorites: liked.loading,
    loadMoreFavorites: liked.loadMore,
    addAsset,
    addInput,
    removeInput,
    consent,
    setConsent,
    aspect: safeAspect,
    setAspect,
    duration,
    durationLabel: formatDuration(duration),
    setDuration,
    resolution: safeResolution,
    setResolution,
    resolutionLabel: isAudio ? STUDIO_COPY.controls.format : STUDIO_COPY.controls.resolution,
    audio,
    setAudio,
    credits,
    submission,
    validation,
    submit,
    resetSubmission,
    activeId,
    setActiveId,
    selectTake,
    selectRender,
    removeRender,
    reuseRender,
    activeRender,
    activeRenderId,
    renders,
    activeRenderCount,
    maxRenders: MAX_ACTIVE_RENDERS,
    loadMoreGenerations,
    hasMoreGenerations: Boolean(historyCursor),
    loadingHistory,
    activeModels,
    selectedModel,
    aspectOptions: aspectRatiosFor(selectedModel),
    durationOptions: durationsFor(selectedModel),
    resolutionOptions: resolutionsFor(selectedModel),
    cost,
    takes,
    presets,
    active,
    mode: initialMode,
    isVideo,
    isAudio,
    vertical,
    cinema,
    cssAspect,
    aspectLabel: aspectRatioLabel(safeAspect),
  };
}
