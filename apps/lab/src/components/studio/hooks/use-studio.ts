"use client";

import { useModelAvailability } from "./use-model-availability";
import { inputSizing, promptRules } from "@aquile/contracts/prompt";
import { submissionRetry } from "@/lib/generations/submission-retries";
import { prepareSubmission } from "../submission";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSetAtom, useStore } from "jotai";
import { useStudioMedia } from "./use-studio-media";

import type { MediaItem } from "@/lib/media/types";
import type { StudioRender, StudioSubmission, StudioWorkspaceProps, StudioValidation } from "../types";
import { useStudioInputs } from "./use-studio-inputs";
import type { GenerationTask, StudioTake } from "@/lib/catalog/types";
import { MAX_ACTIVE_RENDERS, STUDIO_COPY, STUDIO_TASKS, TASK_FIELDS } from "../constants";
import { readStudioBalance, revalidateUserMedia, submitGeneration } from "../actions";
import {
  availableWorkflows,
  quoteTotalFor,
  formatDuration,
  generationToRender,
  mergeRenders,
  resolveGenerationTask,
} from "../utils";
import {
  aspectRatioLabel,
  aspectRatiosFor,
  durationsFor,
  resolutionsFor,
  supportsModelTask,
} from "@/lib/catalog/options";
import {
  aspectRatioAtom,
  audioAtom,
  consentAtom,
  draftOwnerAtom,
  durationAtom,
  inputsAtom,
  promptAtom,
  resolutionAtom,
  selectedModelAtom,
  studioDraftAtom,
  taskAtom,
} from "@/lib/generations/draft";
import { useSharedState } from "@/hooks/use-shared-state";

import { useEditSource } from "./use-edit-source";
import { studioTaskFor } from "../studio-selection";
import { syncStudioQuery } from "../studio-query";
import { useStudioHistory } from "./use-studio-history";
import { useGenerationPolling } from "./use-generation-polling";
import { previewTabAtom } from "../state";
import { useRefreshBalance } from "@/lib/billing/use-refresh-balance";
import { useLoginDraft } from "./use-login-draft";

const EMPTY_MEDIA: MediaItem[] = [];
const EMPTY_RENDERS: StudioRender[] = [];
const EMPTY_TAKES: StudioTake[] = [];

export function useStudio({
  initialMode,
  models: activeModels,
  selectedModel,
  takes = EMPTY_TAKES,
  presets = EMPTY_MEDIA,
  assets: initialAssets,
  favorites: initialFavorites,
  catalogPending = false,
  historyPending = false,
  initialGenerations = EMPTY_RENDERS,
  initialGenerationsCursor = null,
  initialAssetsCursor = null,
  initialFavoritesCursor = null,
}: StudioWorkspaceProps) {
  const store = useStore();
  const { signIn, user: signedInUser, loading: sessionLoading } = useLoginDraft(initialMode, activeModels);
  const refreshBalance = useRefreshBalance(readStudioBalance);
  const [task, setTaskValue] = useSharedState(taskAtom);
  const [prompt, setPrompt] = useSharedState(promptAtom);
  const [, setModel] = useSharedState(selectedModelAtom);
  const [aspect, setAspect] = useSharedState(aspectRatioAtom);
  const [selectedDuration, setDuration] = useSharedState(durationAtom);
  const [resolution, setResolutionAtom] = useSharedState(resolutionAtom);
  const [requestedAudio, setAudio] = useSharedState(audioAtom);
  const caps = selectedModel.capabilities;
  const safeResolution = caps.resolutions.includes(resolution) ? resolution : (caps.resolutions[0] ?? "Original");
  const ratios = caps.aspectRatiosByResolution?.[safeResolution] ?? caps.aspectRatios;

  const setInputs = useSetAtom(inputsAtom);
  const [orientation, setOrientation] = useState<"image" | "video">("video");
  const [keepOriginalSound, setKeepOriginalSound] = useState(true);
  const [voice, setVoice] = useState("English_expressive_narrator");
  const [lyrics, setLyrics] = useState("");
  const [consent, setConsent] = useSharedState(consentAtom);
  const [submission, setSubmission] = useState<StudioSubmission>({ status: "idle" });
  const [validation, setValidation] = useState<StudioValidation>({
    prompt: false,
    consent: false,
    inputs: [],
    version: 0,
  });

  const [activeId, setActiveId] = useState("");
  const setPreviewTab = useSetAtom(previewTabAtom);
  const { renders, setRenders, activeRenderId, setActiveRenderId, historyPage, removeRender } = useStudioHistory(
    initialMode,
    activeModels,
    initialGenerations,
    initialGenerationsCursor,
  );
  const media = useStudioMedia(
    signedInUser?.id,
    initialAssets,
    initialAssetsCursor,
    initialFavorites,
    initialFavoritesCursor,
  );
  const { assets, favorites, assetPage, favoritePage, addAsset } = media;
  const taskTabs = useMemo(() => availableWorkflows(initialMode, activeModels), [initialMode, activeModels]);

  useEffect(() => {
    setTaskValue((current) =>
      current && taskTabs.some((tab) => tab.task === current) ? current : (taskTabs[0]?.task ?? null),
    );
  }, [taskTabs, setTaskValue]);

  const setTask = useCallback(
    (next: GenerationTask | null) => {
      if (next === task) return;
      const keepClip =
        (task === "character_swap" && next === "video_to_video") ||
        (task === "video_to_video" && next === "character_swap");
      if (next === "character_swap" || task === "character_swap" || next === "lip_sync" || next === "video_to_audio")
        setPrompt("");
      setTaskValue(next);
      setInputs((current) => (keepClip ? current.filter((input) => input.role === "source_video") : []));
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
      const syncResolution = new URLSearchParams(window.location.search).has("resolution")
        ? nextModel.capabilities.resolutions.includes(resolution)
          ? resolution
          : (nextModel.capabilities.resolutions[0] ?? null)
        : undefined;
      syncStudioQuery(next, nextModel.slug, syncResolution);
    },
    [
      task,
      setPrompt,
      activeModels,
      resolution,
      selectedModel,
      setActiveRenderId,
      setConsent,
      setInputs,
      setModel,
      setTaskValue,
    ],
  );

  const resolvedTask = useMemo(() => {
    const preferred = task && taskTabs.some((tab) => tab.task === task) ? task : (taskTabs[0]?.task ?? null);

    if (!preferred || supportsModelTask(selectedModel, preferred)) return preferred;

    return taskTabs.find((tab) => supportsModelTask(selectedModel, tab.task))?.task ?? null;
  }, [selectedModel, task, taskTabs]);

  const setResolution = useCallback(
    (nextResolution: string) => {
      setResolutionAtom(nextResolution);
      syncStudioQuery(resolvedTask, selectedModel.slug, nextResolution);
    },
    [resolvedTask, selectedModel.slug, setResolutionAtom],
  );

  const changeModel = useCallback(
    (id: string) => {
      setModel(id);
      const model = activeModels.find((item) => item.id === id);
      if (!model) return;
      const syncResolution = new URLSearchParams(window.location.search).has("resolution")
        ? model.capabilities.resolutions.includes(resolution)
          ? resolution
          : (model.capabilities.resolutions[0] ?? null)
        : undefined;
      syncStudioQuery(resolvedTask, model.slug, syncResolution);
    },
    [activeModels, resolvedTask, resolution, setModel],
  );

  const { inputs, addInput, removeInput, taskSlots, slotsForModel } = useStudioInputs(
    selectedModel,
    resolvedTask,
    presets,
    media,
  );
  const effectiveTask = resolvedTask ? resolveGenerationTask(resolvedTask, inputs) : null;
  const audio = caps.audio && requestedAudio && effectiveTask !== "motion_control" && effectiveTask !== "lip_sync";
  const durationRole =
    effectiveTask === "lip_sync" && selectedModel.slug === "kling-lip-sync" ? "source_audio" : "source_video";
  const sourceEdit =
    effectiveTask === "motion_control" ||
    effectiveTask === "lip_sync" ||
    effectiveTask === "video_to_audio" ||
    ((effectiveTask === "video_to_video" || effectiveTask === "character_swap") &&
      caps.videoEditReferences === "source");
  const sourceId = inputs.find((input) => input.role === durationRole)?.assetId;
  const clip = useEditSource(sourceEdit ? sourceId : undefined, assets, favorites, presets);
  const duration = clip.seconds ?? selectedDuration;
  const ratio = clip.aspect ?? aspect;
  const safeAspect = ratios.includes(ratio) ? ratio : (ratios[0] ?? "1:1");
  const durationOptions = durationsFor(selectedModel, effectiveTask);
  useEffect(() => {
    if (
      clip.seconds === undefined &&
      durationOptions.length &&
      !durationOptions.includes(duration) &&
      store.get(durationAtom) === duration
    ) {
      setDuration(durationOptions[0]);
    }
  }, [clip.seconds, durationOptions, duration, store, setDuration]);

  const [outputFormat, setOutputFormat] = useState<"PNG" | "JPG" | "WEBP">("PNG");
  const sizing = inputSizing(selectedModel.slug, inputs);
  const taskFields = useMemo(
    () =>
      sourceEdit
        ? { ...TASK_FIELDS[effectiveTask!], aspect: false, duration: false }
        : resolvedTask
          ? {
              ...TASK_FIELDS[resolvedTask],
              aspect: sizing === "dimensions" && TASK_FIELDS[resolvedTask].aspect,
              resolution: sizing !== "source" && TASK_FIELDS[resolvedTask].resolution,
              duration:
                !(selectedModel.slug === "luma-ray-3-2" && effectiveTask === "video_to_video") &&
                TASK_FIELDS[resolvedTask].duration,
            }
          : {
              prompt: true,
              inputs: false,
              aspect: initialMode !== "audio",
              duration: true,
              resolution: true,
              audio: false,
              consent: false,
            },
    [sourceEdit, resolvedTask, initialMode, sizing, selectedModel.slug, effectiveTask],
  );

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
      const tool = studioTaskFor(initialMode, render.settings.task);
      setTaskValue(tool);
      setVoice(render.settings.voice ?? "English_expressive_narrator");
      setOrientation(render.settings.orientation ?? "video");
      setKeepOriginalSound(render.settings.keepOriginalSound ?? true);
      setLyrics(render.settings.lyrics ?? "");
      setOutputFormat(render.settings.outputFormat ?? "PNG");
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
      syncStudioQuery(tool, model.slug, render.settings.resolution);
    },
    [
      activeModels,
      initialMode,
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

  const rules = promptRules(selectedModel.slug, effectiveTask, inputs, prompt);
  const promptRequired = taskFields.prompt && rules.required;
  const promptError = taskFields.prompt ? rules.error : null;
  const { checking, unavailable } = useModelAvailability(selectedModel.slug);
  const blocked = catalogPending || checking || unavailable;
  const sourceError =
    clip.seconds !== undefined && !durationOptions.includes(clip.seconds)
      ? clip.seconds
        ? "This clip length is unsupported. Choose another clip or model."
        : "Could not read the clip length. Choose another clip."
      : null;
  const cost = {
    total: clip.pending || sourceError ? null : quoteTotalFor(selectedModel, safeResolution, duration, audio, prompt),
    pending: clip.pending,
  };

  const submit = useCallback(async () => {
    if (submission.status === "submitting" || activeRenderCount >= MAX_ACTIVE_RENDERS) return;

    if (sessionLoading || blocked || cost.total === null) return;

    const text = taskFields.prompt ? prompt.trim() : "";
    const missingInputs = taskSlots
      .filter((slot) => inputs.filter((input) => input.role === slot.role).length < slot.min)
      .map((slot) => slot.role);
    const promptMissing = !!promptError;
    const consentMissing = taskFields.consent && !consent;

    if (signedInUser && (promptMissing || missingInputs.length > 0 || consentMissing)) {
      setValidation((current) => ({
        prompt: promptMissing,
        consent: consentMissing,
        inputs: missingInputs,
        version: current.version + 1,
      }));
      return;
    }

    if (!signedInUser) {
      signIn();
      return;
    }
    setValidation({ prompt: false, consent: false, inputs: [], version: 0 });
    setActiveId("");

    const draft = store.get(studioDraftAtom);
    setPreviewTab("generations");

    const retry = submissionRetry(signedInUser.id, initialMode);
    const prepared = prepareSubmission(
      {
        prompt: text,
        modelId: selectedModel.id,
        inputs,
        settings: {
          mode: initialMode,
          resolution: safeResolution,
          aspectRatio: safeAspect,
          durationSeconds:
            initialMode === "image" ||
            (initialMode === "audio" && selectedModel.capabilities.durationsSeconds.length === 0)
              ? null
              : duration,
          audio,
          task: effectiveTask,
          ...(effectiveTask === "motion_control" ? { orientation, keepOriginalSound } : {}),
          ...(effectiveTask === "text_to_speech" && selectedModel.slug === "minimax-speech-2-8" ? { voice } : {}),
          ...(effectiveTask === "text_to_music" && selectedModel.slug === "minimax-music-2-6" && lyrics.trim()
            ? { lyrics: lyrics.trim() }
            : {}),
          ...(effectiveTask === "upscale" ? { outputFormat } : {}),
        },
      },
      selectedModel.displayName,
      cost.total,
      retry.current,
    );
    const { render } = prepared;
    const localId = render.id;
    retry.save(prepared.retry);
    setSubmission({ status: "submitting" });
    setRenders((current) => [render, ...current]);
    setActiveRenderId(localId);

    try {
      const result = await submitGeneration(prepared.input);
      if (store.get(draftOwnerAtom) !== signedInUser.id) return;

      if (result.ok) {
        const accepted = generationToRender(result.generation, selectedModel.displayName);
        retry.resolve(prepared.retry);
        setRenders((current) =>
          mergeRenders(
            current.filter((item) => item.id !== localId),
            [accepted],
          ),
        );
        setActiveRenderId((current) => (current === localId ? accepted.id : current));
        if (store.get(studioDraftAtom) === draft) {
          setPrompt("");
          setInputs([]);
          setValidation({ prompt: false, consent: false, inputs: [], version: 0 });
        }
        setSubmission({ status: "accepted", generation: result.generation });
        void refreshBalance();
        if (accepted.status === "succeeded") void revalidateUserMedia();
        return;
      }

      setRenders((current) => current.filter((item) => item.id !== localId));
      setActiveRenderId((current) => (current === localId ? "" : current));

      if (result.status === 401) {
        setSubmission({ status: "idle" });
        signIn();
        return;
      }

      if (result.status === 402) {
        retry.resolve(prepared.retry);
        setSubmission({ status: "funds", message: result.message });
        void refreshBalance();
        return;
      }

      if (result.status === 400 || result.status === 409 || result.status === 422) retry.resolve(prepared.retry);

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
    orientation,
    keepOriginalSound,
    voice,
    lyrics,
    effectiveTask,
    outputFormat,
    taskSlots,
    taskFields,
    promptError,
    inputs,
    consent,
    cost.total,
    store,
    refreshBalance,
    signIn,
    blocked,
    sessionLoading,
    setPrompt,
    setInputs,
    signedInUser,
    setPreviewTab,
  ]);

  useGenerationPolling(signedInUser?.id, renders, setRenders, refreshBalance);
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
    orientation,
    setOrientation,
    keepOriginalSound,
    setKeepOriginalSound,
    voice,
    setVoice,
    lyrics,
    setLyrics,
    task: resolvedTask,
    outputFormat,
    setOutputFormat,
    setTask,
    taskTabs,
    slotsForModel,
    taskSlots,
    taskFields,
    promptRequired,
    promptError,
    taskLabel:
      taskTabs.find((tab) => tab.task === resolvedTask)?.label ??
      STUDIO_TASKS[initialMode].find((tab) => tab.task === resolvedTask)?.label,
    inputs,
    assets,
    favorites,
    assetPage,
    favoritePage,
    addAsset,
    addInput,
    removeInput,
    consent,
    setConsent,
    aspect: safeAspect,
    setAspect,
    duration,
    sourceError,
    durationLabel: formatDuration(duration),
    setDuration,
    resolution: safeResolution,
    setResolution,
    resolutionLabel: isAudio ? STUDIO_COPY.controls.format : STUDIO_COPY.controls.resolution,
    audio,
    setAudio,
    submission,
    validation,
    signIn,
    submit,
    resetSubmission,
    activeId,
    setActiveId,
    selectTake,
    selectRender,
    removeRender,
    reuseRender,
    activeRender,
    activeRenderId: activeRender?.id ?? "",
    renders,
    activeRenderCount,
    maxRenders: MAX_ACTIVE_RENDERS,
    historyPage,
    catalogPending: blocked,
    unavailable,
    historyPending,
    activeModels,
    selectedModel,
    aspectOptions: aspectRatiosFor(selectedModel, safeResolution),
    durationOptions,
    resolutionOptions: resolutionsFor(selectedModel),
    cost: { ...cost, pending: catalogPending || cost.pending },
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
