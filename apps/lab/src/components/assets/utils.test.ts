// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { MediaItem, MediaOrigin } from "@/lib/media/types";
import { countSources, assetTime, dayLabel, filterAssets, groupAssetsByDay } from "./utils";

function asset(id: string, uploadedAt?: string, origin: MediaOrigin = "uploaded"): MediaItem {
  return {
    id,
    title: id,
    prompt: "",
    kind: "image",
    category: "Abstract",
    src: "",
    aspect: "1 / 1",
    model: "",
    cost: 0,
    createdAt: uploadedAt ?? "12 min ago",
    uploadedAt,
    origin,
  };
}

describe("asset day grouping", () => {
  const now = new Date("2026-12-02T18:00:00");

  it("names the current and previous day relative to today", () => {
    expect(dayLabel(new Date("2026-12-02T09:00:00"), now)).toBe("Today");
    expect(dayLabel(new Date("2026-12-01T22:30:00"), now)).toBe("Yesterday");
  });

  it("names older days by weekday and date", () => {
    expect(dayLabel(new Date("2026-11-29T12:00:00"), now)).toBe("Sun, Nov 29");
  });

  it("splits a newest-first list into one group per day", () => {
    const groups = groupAssetsByDay(
      [
        asset("a", "2026-12-02T15:00:00"),
        asset("b", "2026-12-02T09:00:00"),
        asset("c", "2026-12-01T21:00:00"),
        asset("d", "2026-11-29T08:00:00"),
      ],
      now,
    );

    expect(groups.map((group) => group.label)).toEqual(["Today", "Yesterday", "Sun, Nov 29"]);
    expect(groups.map((group) => group.items.map((item) => item.id))).toEqual([["a", "b"], ["c"], ["d"]]);
  });

  it("keeps display-only seeds together as earlier uploads", () => {
    const groups = groupAssetsByDay([asset("a"), asset("b", "2026-12-02T15:00:00")], now);

    expect(groups.map((group) => group.label)).toEqual(["Earlier", "Today"]);
  });

  it("shows the upload time under a tile", () => {
    expect(assetTime(asset("a", "2026-12-02T15:07:00"))).toMatch(/3:07/);
    expect(assetTime(asset("b"))).toBe("12 min ago");
  });
});

describe("asset filters", () => {
  const assets = [
    { ...asset("a", undefined, "generated"), kind: "video" as const },
    asset("b", undefined, "uploaded"),
    asset("c", undefined, "generated"),
    asset("d", undefined, "uploaded"),
  ];

  it("narrows the list to one source", () => {
    expect(filterAssets(assets, "all").map((item) => item.id)).toEqual(["a", "b", "c", "d"]);
    expect(filterAssets(assets, "generated").map((item) => item.id)).toEqual(["a", "c"]);
    expect(filterAssets(assets, "uploaded").map((item) => item.id)).toEqual(["b", "d"]);
    expect(filterAssets(assets, "favorites", new Set(["b", "d"])).map((item) => item.id)).toEqual(["b", "d"]);
  });

  it("counts every source", () => {
    expect(countSources(assets)).toEqual({ all: 4, favorites: 0, viral: 0, generated: 2, uploaded: 2 });
    expect(countSources(assets, new Set(["a", "d"]))).toEqual({
      all: 4,
      favorites: 2,
      viral: 0,
      generated: 2,
      uploaded: 2,
    });
  });
});
