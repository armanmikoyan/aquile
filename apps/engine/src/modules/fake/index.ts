import { fakeProvider } from "./providers";

/** Development uses the production adapter with an in-process HTTP transport. */
export const fake = {
  provider: fakeProvider,
};
