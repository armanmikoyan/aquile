import { useCallback, useEffect, useMemo } from "react";
import { useStore } from "jotai";
import { attachmentAtom, inputsAtom } from "@/lib/generations/draft";
import type { GenerationInputRef } from "@/lib/generations/types";
import type { ModelOption, GenerationTask } from "@/lib/catalog/types";
import type { MediaItem } from "@/lib/media/types";
import { useSharedState } from "@/hooks/use-shared-state";
import { attachmentAsset, createVideoSlots, inputSlotsForTask } from "../utils";
import type { useStudioMedia } from "./use-studio-media";

export function useStudioInputs(
  selectedModel: ModelOption,
  resolvedTask: GenerationTask | null,
  presets: MediaItem[],
  { assets, favorites, assetPage, favoritePage, addAsset }: ReturnType<typeof useStudioMedia>,
  sceneId?: string,
) {
  const store = useStore();
  const [inputRefs, setInputs] = useSharedState(inputsAtom);
  const slotsForModel = useMemo(() => {
    if (!resolvedTask) return [];
    if (resolvedTask === "text_to_video") return createVideoSlots(selectedModel, inputRefs);

    const slots = inputSlotsForTask(selectedModel, resolvedTask);

    if (sceneId) {
      const count = resolvedTask === "image_to_image" ? 2 : 1;
      return slots.map((slot) => (slot.role === "reference_image" ? { ...slot, min: count, max: count } : slot));
    }

    return slots;
  }, [selectedModel, resolvedTask, sceneId, inputRefs]);

  // Generate Video shows both groups, but the engine accepts only one per request.
  const taskSlots = useMemo(() => {
    if (resolvedTask !== "text_to_video") return slotsForModel;
    const selected = inputRefs.find((input) => slotsForModel.some((slot) => slot.role === input.role));
    if (!selected) return slotsForModel;
    return slotsForModel.filter((slot) =>
      selected.role === "reference_image" ? slot.role === "reference_image" : slot.role !== "reference_image",
    );
  }, [resolvedTask, slotsForModel, inputRefs]);

  const inputs = useMemo(
    () => inputRefs.filter((input) => taskSlots.some((slot) => slot.role === input.role)),
    [inputRefs, taskSlots],
  );
  const addInput = useCallback(
    (assetId: string, role: GenerationInputRef["role"]) => {
      setInputs((current) => {
        const slot = taskSlots.find((item) => item.role === role);

        if (!slot) return current;
        const active =
          resolvedTask === "text_to_video"
            ? current.filter((input) => taskSlots.some((allowed) => allowed.role === input.role))
            : current;
        if (active.some((input) => input.assetId === assetId)) return current;

        const count = current.filter((input) => input.role === role).length;

        if (count >= slot.max) return current;

        // Keep frame order stable even if the ending image was picked first.
        return role === "first_frame" ? [{ assetId, role }, ...active] : [...active, { assetId, role }];
      });
    },
    [setInputs, taskSlots, resolvedTask],
  );

  const removeInput = useCallback(
    (assetId: string) => setInputs((current) => current.filter((input) => input.assetId !== assetId)),
    [setInputs],
  );

  const startAssets = assetPage.start;
  const [attachment, setAttachment] = useSharedState(attachmentAtom);

  useEffect(() => {
    if (!attachment || store.get(attachmentAtom) !== attachment) return;

    if (!attachment.asset && startAssets) {
      void startAssets();
      return;
    }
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
  }, [store, attachment, startAssets, assets, taskSlots, addAsset, addInput, setAttachment]);

  // Restore references from a sign-in redirect even before the picker opens.
  const startFavorites = favoritePage.start;
  useEffect(() => {
    if (inputRefs.some((ref) => ![...assets, ...favorites, ...presets].some((asset) => asset.id === ref.assetId))) {
      void startAssets?.();
      void startFavorites?.();
    }
  }, [inputRefs, assets, favorites, presets, startAssets, startFavorites]);

  return { inputs, addInput, removeInput, taskSlots, slotsForModel };
}
