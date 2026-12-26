import { modelLogoSource } from "./logo-source";
import { fireEvent, render } from "@testing-library/react";
import { expect, it } from "vitest";
import { ModelImage } from "./model-image";

it("shows a placeholder per logo until it loads or fails", () => {
  const logo = (src: string) => <ModelImage src={src} className="size-4" size={16} fallback="AB" />;
  const { container, rerender } = render(logo("/first.svg"));
  const skeleton = () => container.querySelector(".skeleton-pulse");
  expect(skeleton()).toBeInTheDocument();
  fireEvent.load(container.querySelector("img")!);
  expect(skeleton()).toBeNull();
  rerender(logo("/second.svg"));
  expect(skeleton()).toBeInTheDocument();
  fireEvent.error(container.querySelector("img")!);
  expect(skeleton()).toBeNull();
  expect(container).toHaveTextContent("AB");
});

it("prefers local vector marks even without a vendor image and preserves unknown sources", () => {
  expect(modelLogoSource("MiniMax", "/logo.png")).toBe("/logos/models/minimax.svg");
  expect(modelLogoSource("Black Forest Labs")).toBe("/logos/models/black-forest-labs.svg");
  expect(modelLogoSource("Unknown", "/logo.png")).toBe("/logo.png");
  expect(modelLogoSource()).toBeUndefined();
});
