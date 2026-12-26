import { Studio } from "./index";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";

// Keep the same controls and guide while the server resolves the URL selection.
export function StudioSkeleton({ mode, models }: { mode: GenerationMode; models: ModelOption[] }) {
  return <Studio initialMode={mode} models={models} catalogPending historyPending />;
}
