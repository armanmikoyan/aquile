import "server-only";

/** Read at request time: the same Lab image can run with different client tokens. */
export function getPaddleConfig() {
  const env = process.env;
  const token = env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN?.trim() || env.PADDLE_CLIENT_TOKEN?.trim() || "";
  const environment = env.NEXT_PUBLIC_PADDLE_ENV?.trim() || env.PADDLE_ENVIRONMENT?.trim();

  return {
    paddleClientToken: token,
    paddleEnvironment: environment === "sandbox" || environment === "production" ? environment : undefined,
  } as const;
}
