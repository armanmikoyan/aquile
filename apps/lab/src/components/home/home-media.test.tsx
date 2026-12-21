import { Home } from "./index";
import { IMAGE_GRID_CELLS, VIDEO_GRID_CELLS, PRICING_GRID_CELLS } from "./constants";
import "@/test/setup/media";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { HomeMediaTile } from "./home-media-tile";

const videoItem = testMediaItems.find((item) => item.kind === "video")!;
const imageItem = testMediaItems.find((item) => item.kind === "image")!;

describe("home media tile", () => {
  it("shows the image without a load event and defers offscreen video players", () => {
    const { container } = render(<HomeMediaTile item={videoItem} />);
    const image = container.querySelector("img")!;
    expect(image.parentElement).toHaveClass("opacity-100");
    expect(image).toHaveAttribute("fetchpriority", "low");
    expect(container.querySelector("video")).toBeNull();
  });

  it("labels a video and shows its cost when asked", () => {
    const { container } = render(<HomeMediaTile item={videoItem} showCost compact showBadges />);

    fireEvent.load(container.querySelector("img")!);

    expect(screen.getByRole("link")).toHaveAttribute("href", "/create/video");
    expect(screen.getByRole("img", { name: "Video" })).toBeInTheDocument();
    expect(screen.getByText(/^\$\d\.\d{2}$/)).toBeInTheDocument();
  });

  it("labels an image and omits the cost by default", () => {
    const { container } = render(<HomeMediaTile item={imageItem} showBadges />);

    fireEvent.load(container.querySelector("img")!);

    expect(screen.getByRole("link")).toHaveAttribute("href", "/create/image");
    expect(screen.getByRole("img", { name: "Image" })).toBeInTheDocument();
    expect(screen.queryByText(/^\$\d\.\d{2}$/)).not.toBeInTheDocument();
  });

  it("reveals the label when the poster fails", () => {
    const { container } = render(<HomeMediaTile item={imageItem} showBadges />);

    fireEvent.error(container.querySelector("img")!);

    expect(screen.getByRole("img", { name: "Image" })).toBeInTheDocument();
  });

  it("keeps every tile in a section on one forced ratio", () => {
    render(<HomeMediaTile item={videoItem} ratio="3 / 4" showBadges />);

    expect(screen.getByRole("link")).toHaveStyle({ aspectRatio: "3 / 4" });
    expect(screen.queryByText("3:4")).not.toBeInTheDocument();
  });
});

it("keeps individual placeholders in the hero and each gallery while site data loads", () => {
  const { container } = render(<Home loading />);
  const counts = Array.from(
    container.querySelectorAll("section"),
    (section) => section.querySelectorAll("[data-media-skeleton]").length,
  );
  expect(counts).toEqual([15, VIDEO_GRID_CELLS.length, IMAGE_GRID_CELLS.length, PRICING_GRID_CELLS.length]);
});
