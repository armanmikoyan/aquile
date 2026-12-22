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
