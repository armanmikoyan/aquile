import { fakeProvider } from "./providers";

/**
 * Temporary dev stand-ins: a provider that renders a placeholder instead of
 * Runware, and unpaid top-ups for local testing. Delete this module once
 * Runware is wired.
 */
export const fake = {
  provider: fakeProvider,
};
