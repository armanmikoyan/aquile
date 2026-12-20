import "@/test/setup/media";
import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fireLikeBurst, LikeBurstLayer } from "./like-burst";

const rect = { left: 100, top: 100, width: 20, height: 20 } as DOMRect;

describe("like burst", () => {
  it("renders the particles in a fixed layer above the page", () => {
    render(<LikeBurstLayer />);

    act(() => fireLikeBurst(rect));

    const particles = document.querySelectorAll(".z-\\[9999\\] span span");

    expect(particles).toHaveLength(8);
  });
});
