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

it("applies the shared shape filter only to known vendor tiles", () => {
  const logo = (vendor: string) => (
    <ModelImage vendor={vendor} src="/logo.png" size={16} className="size-4" fallback="AB" />
  );
  const { container, rerender } = render(logo("MiniMax"));
  expect(container.querySelector("img")?.style.filter).toContain("vendor-mark-");
  rerender(logo("Unknown"));
  expect(container.querySelector("img")?.style.filter).toBe("");
});

it("keeps the original pixels for Runware marks before filtering", () => {
  const src = "https://assets.runware.ai/mark.png";
  const { container } = render(<ModelImage vendor="Google" src={src} size={24} className="size-6" fallback="G" />);
  expect(container.querySelector("img")).toHaveAttribute("src", src);
});
