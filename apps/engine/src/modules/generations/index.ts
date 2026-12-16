import { runwareProvider } from "./providers/runware";
import * as service from "./service";

/** Generation jobs: quoting and queueing requests, running them through a provider, and announcing results. */
export const generations = {
  getGeneration: service.getGeneration,
  getGenerationForAsset: service.getGenerationForAsset,
  onFinished: service.onFinished,
  processNextJob: service.processNextJob,
  runWorker: service.runWorker,
};

export { runwareProvider };

export type { GenerationProvider, ProviderInput, ProviderJob, ProviderResult } from "./providers/types";
export type { GenerationFinished, GenerationStatus, GenerationView } from "./types";
