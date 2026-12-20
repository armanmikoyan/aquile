import { GENERATION_MODES } from "@/components/studio/constants";
import type { GenerationMode } from "@/lib/catalog/types";

export { studioTakes } from "@/lib/site/utils";

export function isGenerationMode(value: string): value is GenerationMode {
  return GENERATION_MODES.includes(value as GenerationMode);
}
