import { runwareProvider } from "./providers/runware";
import { expireReceipts } from "./repository";
import * as service from "./service";

/** Generation jobs: quoting and queueing requests, running them through a provider, and announcing results. */
export const generations = {
  getGeneration: service.getGeneration,
  getGenerationForAsset: service.getGenerationForAsset,
  runWorker: service.runWorker,
  recoverInterruptedJobs: service.recoverInterruptedJobs,
  expireReceipts,
};

export { runwareProvider };
export { createRunwareProvider } from "./providers/runware";

export type { GenerationProvider, ProviderInput, ProviderJob, ProviderResult } from "./providers/types";
export type { GenerationStatus, GenerationView } from "./types";
