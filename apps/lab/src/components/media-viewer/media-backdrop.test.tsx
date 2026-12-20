import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { MediaBackdrop } from "./media-backdrop";
import type { MediaItem } from "@/lib/media/types";

const image = testMediaItems.find((item) => item.kind === "image")!;
const audio: MediaItem = { ...image, kind: "audio", poster: undefined };

describe("media backdrop", () => {
  it("blurs a poster behind the asset", () => {
    const { container } = render(<MediaBackdrop item={image} />);

    expect(container.querySelector("img")).toHaveAttribute("src", image.poster);
  });

  it("uses a soft gradient for assets without a frame", () => {
    const { container } = render(<MediaBackdrop item={audio} />);

    expect(container.querySelector("img")).toBeNull();
  });
});
