import type { EngineErrorResponse } from "@aquile/contracts/errors";

export type EngineHeaders = Record<string, string>;

export type EngineFailure = EngineErrorResponse["error"] & { ok: false };

export type EngineResult<T> =
  | {
      ok: true;
      data: T;
    }
  | EngineFailure;

export type EngineRequestOptions = {
  method?: string;
  token?: string | null;
  headers?: EngineHeaders;
  body?: unknown;
};
