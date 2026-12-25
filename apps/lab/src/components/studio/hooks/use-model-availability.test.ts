import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useModelAvailability } from "./use-model-availability";

afterEach(() => {
  vi.unstubAllGlobals();
});
it("blocks disabled selections and allows an available replacement", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ slugs: ["online"] })));
  const { result, rerender } = renderHook((slug: string) => useModelAvailability(slug), { initialProps: "offline" });
  expect(result.current.checking).toBe(true);
  await waitFor(() => expect(result.current.unavailable).toBe(true));
  rerender("online");
  expect(result.current).toEqual({ checking: false, unavailable: false });
});
it("leaves the final decision to Engine if the initial status request fails", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  const { result } = renderHook(() => useModelAvailability("online"));
  await waitFor(() => expect(result.current).toEqual({ checking: false, unavailable: false }));
});
