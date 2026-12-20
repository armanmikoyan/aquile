// @vitest-environment node
import { describe, expect, it } from "vitest";
import { mediaPath } from "./query";

describe("mediaPath", () => {
  it("returns the plain collection URL with no filters", () => {
    expect(mediaPath()).toBe("/api/v1/media");
  });

  it("encodes every supported filter once", () => {
    expect(mediaPath({ kind: "video", origin: "generated", favorite: true, limit: 15, cursor: "next id" })).toBe(
      "/api/v1/media?origin=generated&kind=video&favorite=true&limit=15&cursor=next+id",
    );
  });
});
