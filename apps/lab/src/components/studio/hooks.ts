"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, type WritableAtom } from "jotai";
import { useLoginHref, useSessionUser } from "@/components/auth/hooks";
import { appendUniqueMedia } from "@/components/media-card/utils";
import type { MediaItem } from "@/components/media-card/types";
import { loadFavoritePage } from "@/components/favorites/actions";
import { loadMediaPage } from "@/lib/media/actions";
import type {
  GenerationInputRef,
  GenerationMode,
  GenerationTask,
  ModelOption,
  Quote,
  StudioRender,
  StudioSubmission,
  StudioTake,
  EngineGenerationView,
  StudioValidation,
  SubmitGenerationInput,
} from "./types";
import { ASPECT_RATIOS, DEFAULT_TASK, MAX_ACTIVE_RENDERS, STUDIO_COPY, STUDIO_TASKS, TASK_FIELDS } from "./constants";
import {
  deleteGeneration,
  getActiveGenerations,
  getGenerations,
  getGeneration,
  revalidateUserMedia,
  submitGeneration,
} from "./actions";
import {
  aspectRatiosFor,
  attachmentAsset,
  durationsFor,
  formatDuration,
  generationToRender,
  inputSlotsForTask,
  mergeRenders,
  microsToUSD,
  modelsForMode,
  outputItem,
  quoteTotalFor,
  resolutionsFor,
  resolveGenerationTask,
  supportsModelTask,
} from "./utils";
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
} from "./state";

export function useSharedState<Value, Args extends unknown[], Result>(atom: WritableAtom<Value, Args, Result>) {
  const store = useStore();
  const [, resync] = useReducer((version: number) => version + 1, 0);

  useEffect(() => {
    resync();
    return store.sub(atom, resync);
  }, [store, atom]);

  const setValue = useCallback((...args: Args) => store.set(atom, ...args), [store, atom]);

  return [store.get(atom), setValue] as const;
}

export function useSelectedModel(mode: GenerationMode, catalog: readonly ModelOption[]) {
  const models = useMemo(() => modelsForMode(catalog, mode), [catalog, mode]);
  const [modelId, setModelId] = useSharedState(selectedModelAtom);
  const [aspect, setAspect] = useSharedState(aspectRatioAtom);
  const [duration, setDuration] = useSharedState(durationAtom);
  const [resolution, setResolution] = useSharedState(resolutionAtom);
  const [audio, setAudio] = useSharedState(audioAtom);

  const selectedModel = models.find((item) => item.id === modelId) ?? models[0] ?? null;

  useEffect(() => {
    if (!selectedModel) return;

    const caps = selectedModel.capabilities;
    if (!caps.aspectRatios.includes(aspect)) {
      setAspect(caps.aspectRatios[0]);
    }
    if (caps.durationsSeconds.length > 0 && !caps.durationsSeconds.includes(duration)) {
      setDuration(caps.durationsSeconds[0]);
    }
    if (!caps.resolutions.includes(resolution)) {
      setResolution(caps.resolutions[0]);
    }
    if (!caps.audio && audio) {
      setAudio(false);
    }
  }, [selectedModel, aspect, duration, resolution, audio, setAspect, setDuration, setResolution, setAudio]);

  return { activeModels: models, selectedModel, setModel: setModelId };
}

export function useGenerationCost(model: ModelOption | null): Quote {
  const [duration] = useSharedState(durationAtom);
  const [resolution] = useSharedState(resolutionAtom);
  const [audio] = useSharedState(audioAtom);

  return useMemo(() => {
    if (!model) return { total: null, pending: false };

    return { total: quoteTotalFor(model, resolution, duration, audio), pending: false };
  }, [model, resolution, duration, audio]);
}

const RENDERS_STORAGE_PREFIX = "studio:renders:v3";
const RENDER_POLL_MS = 2000;
const RENDER_POLL_RETRY_MS = 5000;

type StoredRenders = {
  renders: StudioRender[];
  activeRenderId: string;
};

function readStoredRenders(key: string): StoredRenders | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(key);

    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<StoredRenders>;
    const renders = Array.isArray(parsed.renders)
      ? parsed.renders.filter((item): item is StudioRender =>
          Boolean(item && typeof item.id === "string" && item.status !== "submitting"),
        )
      : [];

    return {
      renders,
      activeRenderId: typeof parsed.activeRenderId === "string" ? parsed.activeRenderId : "",
    };
  } catch {
    return null;
  }
}

export function useStudio(
  initialMode: GenerationMode,
  activeModels: ModelOption[],
  selectedModel: ModelOption,
  takes: StudioTake[] = [],
  presets: MediaItem[] = [],
  initialAssets: MediaItem[] = [],
  initialFavorites: MediaItem[] = [],
  credits = 0,
  initialGenerations: StudioRender[] = [],
  initialGenerationsCursor: string | null = null,
  initialAssetsCursor: string | null = null,
  initialFavoritesCursor: string | null = null,
) {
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
  const [previewTab, setPreviewTab] = useSharedState(previewTabAtom);
  const [renders, setRenders] = useState<StudioRender[]>(initialGenerations);
  const [activeRenderId, setActiveRenderId] = useState("");
  const [historyCursor, setHistoryCursor] = useState(initialGenerationsCursor);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const initialGenerationsRef = useRef(initialGenerations);
  const rendersRef = useRef(renders);
  const settledGenerationIds = useRef(new Set<string>());
  const historyCursorRef = useRef(initialGenerationsCursor);
  const loadingHistoryRef = useRef(false);
  const [assets, setAssets] = useState(initialAssets);
  const [favorites, setFavorites] = useState(initialFavorites);
  const [assetsCursor, setAssetsCursor] = useState(initialAssetsCursor);
  const [favoritesCursor, setFavoritesCursor] = useState(initialFavoritesCursor);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const assetsCursorRef = useRef(initialAssetsCursor);
  const favoritesCursorRef = useRef(initialFavoritesCursor);
  const loadingAssetsRef = useRef(false);
  const loadingFavoritesRef = useRef(false);
  const storageKey = `${RENDERS_STORAGE_PREFIX}:${initialMode}`;
  const skipPersist = useRef(true);

  useEffect(() => {
    const stored = readStoredRenders(storageKey);

    if (!stored) return;

    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;

      const known = new Set(initialGenerationsRef.current.map((render) => render.id));
      const storedRenders = stored.renders.filter((render) => render.status !== "succeeded" || known.has(render.id));
      const restored = mergeRenders(initialGenerationsRef.current, storedRenders);

      setRenders(restored);
      setActiveRenderId(stored.activeRenderId || restored[0]?.id || "");
    });

    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  useEffect(() => {
    if (skipPersist.current) {
      skipPersist.current = false;
      return;
    }

    if (typeof window === "undefined") return;

    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify({ renders, activeRenderId }));
    } catch {
      // Storage can be unavailable in private mode or full; renders still work in memory.
    }
  }, [renders, activeRenderId, storageKey]);

  useEffect(() => {
    const allowed = STUDIO_TASKS[initialMode];
    const fallback = DEFAULT_TASK[initialMode];

    if (!allowed.some((tab) => tab.task === task) && task !== fallback) setTaskValue(fallback);
  }, [initialMode, task, setTaskValue]);

  const setTask = useCallback(
    (next: GenerationTask | null) => {
      setTaskValue(next);
      setInputs([]);
      setConsent(false);
      setValidation({ prompt: false, consent: false, inputs: [], version: 0 });
      setActiveId("");
      setActiveRenderId("");
      setPreviewTab("guide");

      if (!next) return;

      const model = activeModels.find((item) => supportsModelTask(item, next));

      if (model && !supportsModelTask(selectedModel, next)) setModel(model.id);
    },
    [activeModels, selectedModel, setConsent, setInputs, setModel, setPreviewTab, setTaskValue],
  );

  const taskTabs = useMemo(
    () =>
      STUDIO_TASKS[initialMode].map((tab) => ({
        ...tab,
        enabled: supportsModelTask(selectedModel, tab.task),
      })),
    [initialMode, selectedModel],
  );

  const resolvedTask = useMemo(() => {
    const preferred =
      task && STUDIO_TASKS[initialMode].some((tab) => tab.task === task) ? task : DEFAULT_TASK[initialMode];

    if (preferred && supportsModelTask(selectedModel, preferred)) return preferred;

    return STUDIO_TASKS[initialMode].find((tab) => supportsModelTask(selectedModel, tab.task))?.task ?? preferred;
  }, [initialMode, selectedModel, task]);

  const taskSlots = useMemo(() => {
    if (!resolvedTask) return [];

    const slots = inputSlotsForTask(selectedModel, resolvedTask);

    if (resolvedTask === "text_to_video" && !supportsModelTask(selectedModel, "reference_image")) {
      return slots.filter((slot) => slot.role !== "reference_image");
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

    const asset = attachmentAsset(assets, attachment);
    const slot = asset ? taskSlots.find((item) => item.kind === asset.kind) : null;

    if (asset && slot) addInput(asset.id, slot.role);
    setAttachment(null);
  }, [attachment, assets, taskSlots, addInput, setAttachment]);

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
    [setPreviewTab],
  );

  const selectRender = useCallback(
    (id: string) => {
      setActiveRenderId(id);
      setActiveId("");
      setPreviewTab("generations");
    },
    [setPreviewTab],
  );

  useEffect(() => {
    rendersRef.current = renders;
  }, [renders]);

  const removeRender = useCallback(async (id: string) => {
    const target = rendersRef.current.find((item) => item.id === id);
    const finished = target?.status === "succeeded" || target?.status === "failed";

    if (target?.generationId && finished) {
      const result = await deleteGeneration(target.generationId);

      if (!result.ok) return;
    }

    setRenders((current) => current.filter((item) => item.id !== id));
    setActiveRenderId((current) => (current === id ? "" : current));
  }, []);

  const loadMoreGenerations = useCallback(async () => {
    const cursor = historyCursorRef.current;

    if (initialMode === "audio" || !cursor || loadingHistoryRef.current) return;

    loadingHistoryRef.current = true;
    setLoadingHistory(true);

    try {
      const result = await getGenerations(initialMode, cursor);

      if (!result.ok) {
        historyCursorRef.current = null;
        setHistoryCursor(null);
        return;
      }

      const modelNames = new Map(activeModels.map((model) => [model.id, model.displayName]));
      const page = result.generations.map((generation) =>
        generationToRender(generation, modelNames.get(generation.modelId) ?? "Generated"),
      );

      setRenders((current) => mergeRenders(current, page));
      historyCursorRef.current = result.nextCursor;
      setHistoryCursor(result.nextCursor);
    } catch {
      historyCursorRef.current = null;
      setHistoryCursor(null);
    } finally {
      loadingHistoryRef.current = false;
      setLoadingHistory(false);
    }
  }, [activeModels, initialMode]);

  const loadMoreAssets = useCallback(async () => {
    const cursor = assetsCursorRef.current;

    if (!cursor || loadingAssetsRef.current) return;

    loadingAssetsRef.current = true;
    setLoadingAssets(true);

    try {
      const result = await loadMediaPage({ cursor });

      if (!result.ok) {
        assetsCursorRef.current = null;
        setAssetsCursor(null);
        return;
      }

      setAssets((current) => appendUniqueMedia(current, result.items));
      assetsCursorRef.current = result.nextCursor;
      setAssetsCursor(result.nextCursor);
    } catch {
      assetsCursorRef.current = null;
      setAssetsCursor(null);
    } finally {
      loadingAssetsRef.current = false;
      setLoadingAssets(false);
    }
  }, []);

  const loadMoreFavorites = useCallback(async () => {
    const cursor = favoritesCursorRef.current;

    if (!cursor || loadingFavoritesRef.current) return;

    loadingFavoritesRef.current = true;
    setLoadingFavorites(true);

    try {
      const result = await loadFavoritePage(cursor);

      if (!result.ok) {
        favoritesCursorRef.current = null;
        setFavoritesCursor(null);
        return;
      }

      setFavorites((current) => appendUniqueMedia(current, result.items));
      favoritesCursorRef.current = result.nextCursor;
      setFavoritesCursor(result.nextCursor);
    } catch {
      favoritesCursorRef.current = null;
      setFavoritesCursor(null);
    } finally {
      loadingFavoritesRef.current = false;
      setLoadingFavorites(false);
    }
  }, []);

  const reuseRender = useCallback(
    (render: StudioRender) => {
      setPrompt(render.prompt);
      setModel(render.modelId);
      setTaskValue(render.settings.task);
      setAspect(render.settings.aspectRatio);
      setResolution(render.settings.resolution);
      if (render.settings.durationSeconds !== null) setDuration(render.settings.durationSeconds);
      setAudio(render.settings.audio);
      setInputs(render.inputs);
      setValidation({ prompt: false, consent: false, inputs: [], version: 0 });
      setActiveId("");
      setActiveRenderId("");
      setPreviewTab("guide");
    },
    [setAudio, setAspect, setDuration, setInputs, setModel, setPreviewTab, setPrompt, setResolution, setTaskValue],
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

    if (initialMode === "audio") {
      setSubmission({ status: "error", message: STUDIO_COPY.queue.audioUnsupported });
      return;
    }

    setPreviewTab("generations");

    const settings: SubmitGenerationInput["settings"] = {
      mode: initialMode,
      resolution,
      aspectRatio: aspect,
      durationSeconds: initialMode === "image" ? null : duration,
      audio,
      task: resolveGenerationTask(resolvedTask ?? "text_to_video", inputs),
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
    submission.status,
    activeRenderCount,
    prompt,
    initialMode,
    selectedModel,
    resolution,
    aspect,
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

  useEffect(() => {
    const pending = renders.filter(
      (item) => item.generationId && (item.status === "queued" || item.status === "running"),
    );

    if (pending.length === 0) return;

    let cancelled = false;
    let inFlight = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const pendingIds = new Set(
      pending.map((item) => item.generationId).filter((id): id is string => typeof id === "string"),
    );

    function schedule(delay: number) {
      if (!cancelled) timer = setTimeout(() => void poll(), delay);
    }

    async function poll() {
      if (cancelled || inFlight) return;

      if (document.visibilityState === "hidden" || !navigator.onLine) return;

      inFlight = true;

      try {
        const result = await getActiveGenerations();

        if (cancelled) return;
        if (!result.ok) {
          schedule(RENDER_POLL_RETRY_MS);
          return;
        }

        const activeIds = new Set(result.generations.map((generation) => generation.id));
        const missing = pending
          .map((item) => item.generationId)
          .filter((id): id is string => typeof id === "string" && !activeIds.has(id));

        function apply(generations: EngineGenerationView[]) {
          if (generations.length === 0) return;

          const byId = new Map(generations.map((generation) => [generation.id, generation]));
          const completed = generations.filter(
            (generation) =>
              pendingIds.has(generation.id) &&
              generation.status === "succeeded" &&
              generation.output !== null &&
              !settledGenerationIds.current.has(generation.id),
          );

          for (const generation of completed) settledGenerationIds.current.add(generation.id);

          setRenders((current) => {
            let changed = false;
            const next = current.map((item) => {
              const generation = item.generationId ? byId.get(item.generationId) : undefined;

              if (!generation) return item;

              const output = generation.output
                ? outputItem(generation.output, generation.prompt ?? item.prompt, item.modelName)
                : item.output;
              const unchanged =
                item.status === generation.status &&
                item.failureCode === generation.failureCode &&
                item.output?.src === output?.src;

              if (unchanged) return item;

              changed = true;

              return {
                ...item,
                status: generation.status,
                price: microsToUSD(generation.priceMicros),
                output,
                failureCode: generation.failureCode,
              };
            });

            return changed ? next : current;
          });

          if (!cancelled && completed.length > 0) void revalidateUserMedia();
        }

        apply(result.generations);

        if (missing.length > 0) {
          const settled = await Promise.all(missing.map((id) => getGeneration(id)));

          if (cancelled) return;

          apply(settled.flatMap((detail) => (detail.ok ? [detail.generation] : [])));
        }

        schedule(RENDER_POLL_MS);
      } catch {
        schedule(RENDER_POLL_RETRY_MS);
      } finally {
        inFlight = false;
      }
    }

    function wake() {
      if (cancelled || document.visibilityState !== "visible") return;
      if (timer) clearTimeout(timer);
      timer = null;
      void poll();
    }

    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    void poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [renders]);

  const active = takes.find((item) => item.id === activeId) ?? null;
  const isVideo = initialMode === "video";
  const isAudio = initialMode === "audio";
  const vertical = aspect === "9:16" || aspect === "3:4";
  const cinema = aspect === "21:9";
  const cssAspect = aspect.replace(":", " / ");

  return {
    prompt,
    setPrompt,
    setModel,
    task: resolvedTask,
    setTask,
    taskTabs,
    taskSlots,
    taskFields,
    taskLabel: STUDIO_TASKS[initialMode].find((tab) => tab.task === resolvedTask)?.label,
    inputs,
    assets,
    favorites,
    hasMoreAssets: Boolean(assetsCursor),
    loadingAssets,
    loadMoreAssets,
    hasMoreFavorites: Boolean(favoritesCursor),
    loadingFavorites,
    loadMoreFavorites,
    addInput,
    removeInput,
    consent,
    setConsent,
    aspect,
    setAspect,
    duration,
    durationLabel: formatDuration(duration),
    setDuration,
    resolution,
    setResolution,
    resolutionLabel:
      resolvedTask === "motion_control"
        ? STUDIO_COPY.controls.quality
        : isAudio
          ? STUDIO_COPY.controls.format
          : STUDIO_COPY.controls.resolution,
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
    previewTab,
    setPreviewTab,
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
    aspectLabel: ASPECT_RATIOS.find((ratio) => ratio.value === aspect)?.label,
  };
}
