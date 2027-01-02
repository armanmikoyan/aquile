import { studioPath } from "@/components/studio/studio-path";
import { TASK_ICON_KEYS, type StudioTaskTab } from "@/components/studio/constants";
import { TASK_GUIDES } from "@/components/studio/guides/guide-constants";
import { availableWorkflows } from "@/components/studio/utils";
import { MODEL_BADGES } from "@/lib/catalog/constants";
import { supportsModelTask } from "@/lib/catalog/options";
import type { MenuFeatureSeed } from "./types";
import type { SiteNavModelSeed } from "@/lib/site/types";
import type { GenerationMode, Offering } from "@/lib/catalog/types";

const MENU_MODES: Record<string, GenerationMode> = {
  image: "image",
  video: "video",
  audio: "audio",
};

export function menuMode(menuKey: string): GenerationMode | null {
  return MENU_MODES[menuKey] ?? null;
}

/**
 * The mega menu shows the same priced catalog as the studio and pricing table,
 * so a model appears everywhere it is offered and nowhere it is not.
 */
export function menuModelsFromOfferings(
  offerings: readonly Offering[] | undefined,
  menuKey: string,
): SiteNavModelSeed[] {
  const mode = menuMode(menuKey);

  if (!mode) return [];

  return (offerings ?? [])
    .filter(({ model }) => model.capabilities.modes.includes(mode))
    .map(({ model }) => ({
      name: model.name,
      slug: model.slug,
      badge: MODEL_BADGES[model.slug],
      vendor: model.vendor?.name,
      ...(model.vendor?.logoUrl ? { logo: model.vendor.logoUrl } : {}),
      description: model.summary,
    }));
}

function featureSeed(mode: GenerationMode, task: StudioTaskTab, modelSlug?: string): MenuFeatureSeed {
  const params = new URLSearchParams();
  if (modelSlug) params.set("model", modelSlug);

  return {
    name: task.task === "video_to_audio" ? "Video to Sound Effects" : task.label,
    ...(task.task === "text_to_image" ||
    task.task === "image_to_image" ||
    task.task === "upscale" ||
    task.task === "text_to_video" ||
    task.task === "video_to_video" ||
    task.task === "character_swap"
      ? { preview: task.task }
      : {}),
    description: TASK_GUIDES[task.task].body,
    href: studioPath(mode, task.task, params),
    icon: TASK_ICON_KEYS[task.task],
  };
}

/** Every feature the studio can currently run, derived from its offered models. */
export function menuFeaturesFromOfferings(
  offerings: readonly Offering[] | undefined,
  menuKey: string,
): MenuFeatureSeed[] {
  const mode = menuMode(menuKey);

  if (!mode) return [];

  const models = (offerings ?? []).map(({ model }) => model).filter((model) => model.capabilities.modes.includes(mode));

  return availableWorkflows(mode, models).map((task) =>
    featureSeed(mode, task, models.find((model) => supportsModelTask(model, task.task))?.slug),
  );
}
