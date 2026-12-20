import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useFavoriteIds } from "./use-favorite-ids";

it("keeps local changes when Explore receives delayed favorites", async () => {
  let resolve!: (ids: string[]) => void;
  const ids = new Promise<string[]>((done) => {
    resolve = done;
  });
  const { result } = renderHook(() => useFavoriteIds(ids));
  act(() => {
    result.current.setFavorite("new", true);
    result.current.setFavorite("removed", false);
  });
  await act(async () => resolve(["saved", "removed"]));
  expect(result.current.liked).toEqual(new Set(["new", "saved"]));
});
