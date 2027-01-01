import { runwareProvider } from "./providers/runware";
import * as service from "./service";

/** Generation jobs: quoting and queueing requests, running them through a provider, and announcing results. */
export const generations = {
  getGeneration: service.getGeneration,
  getGenerationForAsset: service.getGenerationForAsset,
  processNextJob: service.processNextJob,
  runWorker: service.runWorker,
};

export { runwareProvider };
export { createRunwareProvider } from "./providers/runware";

export type { GenerationProvider, ProviderInput, ProviderJob, ProviderResult } from "./providers/types";
export type { GenerationStatus, GenerationView } from "./types";
