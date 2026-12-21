export const GOOGLE_ONE_TAP_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

export const SIGNED_OUT_EVENT = "auth:signed-out";
export const SIGNED_IN_EVENT = "auth:signed-in";
export const SIGN_OUT_FAILED_EVENT = "auth:sign-out-failed";

export const AUTH_COPY = {
  unavailable: "We couldn’t check your session.",
  retry: "Try again",
  signOutFailed: "Couldn’t sign out. Check your connection and try again.",
  googleFailed: "Google sign-in failed. Try again or use another sign-in method.",
  dismiss: "Dismiss",
};

/** Keep the sign-out progress on screen long enough to register. */
export const SIGN_OUT_MIN_MS = 1500;

/**
 * A session checked this recently is reused by components that mount later
 * (the mobile drawer remounts its account row on every open). Older checks,
 * a returning tab and sign-in events revalidate.
 */
export const SESSION_FRESH_MS = 60_000;

export const GOOGLE_ONE_TAP_OPTIONS = {
  auto_select: false,
  cancel_on_tap_outside: false,
  use_fedcm_for_prompt: true,
} as const;
