import { act, renderHook } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { useMediaPages } from "./use-media-pages";
const load = vi.hoisted(() => vi.fn());
vi.mock("./client", () => ({ loadMediaPage: load, loadFavoritePage: load }));

it("defers the first page, coalesces picker opens and protects the selected account", async () => {
  load
    .mockResolvedValueOnce({ ok: true, items: [{ id: "private" }], ownerId: "other", nextCursor: null })
    .mockResolvedValueOnce({ ok: true, items: [{ id: "mine" }], ownerId: "user", nextCursor: "next" });
  const { result } = renderHook(() => useMediaPages("assets", [], null, "user"));
  expect(load).not.toHaveBeenCalled();
  await act(async () => {
    await Promise.all([result.current.start?.(), result.current.start?.()]);
  });
  expect(load).toHaveBeenCalledTimes(1);
  expect(result.current.items).toEqual([]);
  await act(async () => {
    await result.current.retry?.();
  });
  expect(result.current.items).toEqual([{ id: "mine" }]);
  expect(result.current.start).toBeNull();
  expect(result.current.cursor).toBe("next");
});
