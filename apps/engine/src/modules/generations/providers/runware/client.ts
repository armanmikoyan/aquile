import { RUNWARE_PROVIDER } from "./constants";

export interface RunwareApiErrorShape {
  code?: string;
  message?: string;
  retryable?: boolean;
  retryAfter?: number;
  taskUUID?: string;
  taskType?: string;
  parameter?: string;
}

export interface RunwareResponse<T = RunwareTaskResult> {
  data?: T[];
  errors?: RunwareApiErrorShape[];
}

export interface RunwareTaskResult {
  taskType?: string;
  taskUUID?: string;
  status?: string;
  progress?: number;
  cost?: number;
  imageURL?: string;
  videoURL?: string;
  audioURL?: string;
  error?: { code?: string; message?: string };
}

export class RunwareError extends Error {
  readonly code: string;
  readonly retryable: boolean;
  readonly retryAfter: number | null;
  readonly details: RunwareApiErrorShape | null;

  constructor(code: string, message: string, retryable: boolean, details: RunwareApiErrorShape | null = null) {
    super(message);
    this.name = "RunwareError";
    this.code = code;
    this.retryable = retryable;
    this.retryAfter = details?.retryAfter ?? null;
    this.details = details;
  }
}

function retryableFor(status: number, error?: RunwareApiErrorShape): boolean {
  if (typeof error?.retryable === "boolean") return error.retryable;

  return status === 429 || status >= 500;
}

/** Send one Runware task and return its `data` rows; any upstream error becomes a typed RunwareError. */
export async function runwareRequest<T extends RunwareTaskResult>(
  apiKey: string,
  body: readonly Record<string, unknown>[],
  send: typeof fetch = fetch,
): Promise<T[]> {
  let response: Response;

  try {
    response = await send(RUNWARE_PROVIDER.apiUrl, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(RUNWARE_PROVIDER.timeoutMs),
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";

    throw new RunwareError(
      timedOut ? "provider_timeout" : "provider_error",
      timedOut ? "Runware request timed out." : "Runware request failed.",
      true,
    );
  }

  let payload: RunwareResponse<T>;

  try {
    payload = (await response.json()) as RunwareResponse<T>;
  } catch {
    if (!response.ok) {
      throw new RunwareError(
        "provider_error",
        `Runware request failed with ${response.status}.`,
        retryableFor(response.status),
      );
    }

    throw new RunwareError("provider_error", "Runware returned an invalid response.", true);
  }

  const error = payload.errors?.[0];

  if (error || !response.ok) {
    const status = response.status;
    const retryable = retryableFor(status, error);

    throw new RunwareError(
      error?.code ?? "provider_error",
      error?.message ?? `Runware request failed with ${status}.`,
      retryable,
      error ?? null,
    );
  }

  return payload.data ?? [];
}
