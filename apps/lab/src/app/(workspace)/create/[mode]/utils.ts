import { GENERATION_MODES } from "@/components/studio/constants";
import type { GenerationMode } from "@/components/studio/types";

export { studioTakes } from "@/components/site/utils";

export function isGenerationMode(value: string): value is GenerationMode {
  return GENERATION_MODES.includes(value as GenerationMode);
}
