import "server-only";

/** Resolve the public checkout token only when a transaction is opened. */
export function getPaddleConfig() {
  const env = process.env;
  const token = env.PADDLE_CLIENT_TOKEN?.trim() || env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN?.trim() || "";
  const environment = env.PADDLE_ENVIRONMENT?.trim() || env.NEXT_PUBLIC_PADDLE_ENV?.trim();
  const production = env.AQUILE_ENV ? env.AQUILE_ENV === "production" : env.NODE_ENV === "production";
  const expected = production ? "production" : "sandbox";
  const valid = (!environment || environment === expected) && token.startsWith(production ? "live_" : "test_");
  return {
    paddleClientToken: valid ? token : "",
    paddleEnvironment: expected,
  } as const;
}
