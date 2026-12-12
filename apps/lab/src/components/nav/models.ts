import type { SiteNavModelSeed } from "@/components/site/types";
import type { GenerationMode, Offering } from "@/components/studio/types";

const MENU_MODES: Record<string, GenerationMode> = {
  image: "image",
  video: "video",
  audio: "audio",
};

/**
 * The mega menu shows the same priced catalog as the studio and pricing table,
 * so a model appears everywhere it is offered and nowhere it is not.
 */
export function menuModelsFromOfferings(
  offerings: readonly Offering[] | undefined,
  menuKey: string,
): SiteNavModelSeed[] {
  const mode = MENU_MODES[menuKey];

  if (!mode) return [];

  return (offerings ?? [])
    .filter(({ model }) => model.capabilities.modes.includes(mode))
    .map(({ model }) => ({
      name: model.name,
      slug: model.slug,
      vendor: model.vendor?.name,
      description: model.summary,
    }));
}
