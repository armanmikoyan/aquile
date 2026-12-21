import { afterEach, beforeEach, vi } from "vitest";

const unexpected = new Set<string>();
export async function rejectRequest(input: RequestInfo | URL, _init?: RequestInit): Promise<Response> {
  const url = input instanceof Request ? input.url : String(input);
  unexpected.add(url);
  throw new Error(`Unexpected fetch: ${url}`);
}

export const fetchMock = vi.fn(rejectRequest);
vi.stubGlobal("fetch", fetchMock);

beforeEach(() => {
  unexpected.clear();
  fetchMock.mockReset();
});

afterEach(() => {
  if (unexpected.size) throw new Error(`Unexpected fetch: ${[...unexpected].join(", ")}`);
});
