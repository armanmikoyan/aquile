"use client";

import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSetAtom, useStore, type WritableAtom } from "jotai";
import { useLoginHref, useSessionUser } from "@/components/auth/hooks";
import { appendUniqueMedia } from "@/components/media-card/utils";
import type { MediaItem } from "@/components/media-card/types";
import { loadFavoritePage, loadMediaPage, getGenerationStatuses, getGenerations } from "@/lib/media/client";
import type {
  GenerationInputRef,
  GenerationMode,
  GenerationTask,
  ModelOption,
  Quote,
  StudioRender,
  StudioSubmission,
  StudioTake,
  StudioWorkspaceProps,
  EngineGenerationView,
  StudioValidation,
  SubmitGenerationInput,
} from "./types";
import { MAX_ACTIVE_RENDERS, STUDIO_COPY, STUDIO_TASKS, TASK_FIELDS } from "./constants";
import { deleteGeneration, revalidateUserMedia, submitGeneration } from "./actions";
import {
  aspectRatioLabel,
  aspectRatiosFor,
  attachmentAsset,
  availableTaskTabs,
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
    if (caps.aspectRatios.length > 0 && !caps.aspectRatios.includes(aspect)) {
      setAspect(caps.aspectRatios[0]);
    }
    if (caps.durationsSeconds.length > 0 && !caps.durationsSeconds.includes(duration)) {
      setDuration(caps.durationsSeconds[0]);
    }
    if (caps.resolutions.length > 0 && !caps.resolutions.includes(resolution)) {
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
const EMPTY_MEDIA: MediaItem[] = [];
const EMPTY_RENDERS: StudioRender[] = [];
const EMPTY_TAKES: StudioTake[] = [];

export function syncStudioQuery(task: GenerationTask | null, modelSlug: string | null) {
  const params = new URLSearchParams();
  if (task) params.set("task", task);
  if (modelSlug) params.set("model", modelSlug);

  for (const [key, value] of new URLSearchParams(window.location.search)) {
    if (key !== "task" && key !== "model") params.append(key, value);
  }

  const query = params.toString();
  if (query === window.location.search.slice(1)) return;

  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
  );
}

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
  const skipInitialData = useRef(true);

  useEffect(() => {
    if (skipInitialData.current) {
      skipInitialData.current = false;
      return;
    }

    if (
      initialGenerations.length === 0 &&
      initialGenerationsCursor === null &&
      initialAssets.length === 0 &&
      initialAssetsCursor === null &&
      initialFavorites.length === 0 &&
      initialFavoritesCursor === null
    ) {
      return;
    }

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;

      if (initialGenerations.length > 0 || initialGenerationsCursor !== null) {
        initialGenerationsRef.current = mergeRenders(initialGenerationsRef.current, initialGenerations);
        setRenders((current) => mergeRenders(current, initialGenerations));
        historyCursorRef.current = initialGenerationsCursor;
        setHistoryCursor(initialGenerationsCursor);
      }

      if (initialAssets.length > 0 || initialAssetsCursor !== null) {
        setAssets((current) => appendUniqueMedia(current, initialAssets));
        assetsCursorRef.current = initialAssetsCursor;
        setAssetsCursor(initialAssetsCursor);
      }

      if (initialFavorites.length > 0 || initialFavoritesCursor !== null) {
        setFavorites((current) => appendUniqueMedia(current, initialFavorites));
        favoritesCursorRef.current = initialFavoritesCursor;
        setFavoritesCursor(initialFavoritesCursor);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    initialAssets,
    initialAssetsCursor,
    initialFavorites,
    initialFavoritesCursor,
    initialGenerations,
    initialGenerationsCursor,
  ]);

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
    [activeModels, selectedModel, setConsent, setInputs, setModel, setTaskValue],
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

  const addAsset = useCallback((asset: MediaItem) => {
    setAssets((current) => appendUniqueMedia(current, [asset]));
  }, []);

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

    if (!cursor || loadingHistoryRef.current) return;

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

  const pendingKey = renders
    .flatMap((item) =>
      item.generationId && (item.status === "queued" || item.status === "running") ? [item.generationId] : [],
    )
    .toSorted()
    .join(",");
  useEffect(() => {
    if (!pendingKey) return;
    const pendingIds = new Set(pendingKey.split(","));
    let cancelled = false;
    let inFlight = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    function schedule(delay: number) {
      if (!cancelled) timer = setTimeout(() => void poll(), delay);
    }

    async function poll() {
      if (cancelled || inFlight) return;

      if (document.visibilityState === "hidden" || !navigator.onLine) return;

      inFlight = true;

      try {
        const result = await getGenerationStatuses([...pendingIds]);

        if (cancelled) return;
        if (!result.ok) {
          schedule(RENDER_POLL_RETRY_MS);
          return;
        }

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
  }, [pendingKey]);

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
    favorites,
    hasMoreAssets: Boolean(assetsCursor),
    loadingAssets,
    loadMoreAssets,
    hasMoreFavorites: Boolean(favoritesCursor),
    loadingFavorites,
    loadMoreFavorites,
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

export function useImageGuide(duration: number) {
  const stage = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (paused || reduced || !stage.current) return;
    let visible = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    function sync() {
      clearInterval(timer);
      if (visible && !document.hidden) {
        timer = setInterval(() => setTick((value) => (value + 1) % duration), 60);
      }
    }
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
          });
    observer?.observe(stage.current);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      clearInterval(timer);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [duration, paused, reduced]);

  return { stage, paused, reduced, toggle: () => setPaused((value) => !value), frame: reduced ? duration - 30 : tick };
}
