// @vitest-environment node
import { describe, expect, it } from "vitest";
import { WALL_FAST_SECONDS, WALL_SLOW_SECONDS } from "./constants";
import { wallColumnDuration } from "./utils";

describe("wallColumnDuration", () => {
  it("mirrors the speed from the edges and keeps the middle slow", () => {
    expect([0, 1, 2, 3, 4].map((index) => wallColumnDuration(index, 5))).toEqual([
      WALL_SLOW_SECONDS,
      WALL_FAST_SECONDS,
      WALL_SLOW_SECONDS,
      WALL_FAST_SECONDS,
      WALL_SLOW_SECONDS,
    ]);
  });
});
