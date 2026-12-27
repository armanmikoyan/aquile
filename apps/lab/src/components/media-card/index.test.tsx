import "@/test/setup/media";
import "@/test/mocks/session";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { MediaCard } from ".";
import { MediaViewerProvider } from "@/components/media-viewer";

const item = testMediaItems.find((entry) => entry.kind === "image")!;

describe("media card", () => {
  it("links the Explore action to the original prompt", () => {
    render(<MediaCard item={{ ...item, prompt: "sun & sea" }} showRecreate />);
    fireEvent.load(screen.getByRole("img", { name: item.title }));
    expect(screen.getByRole("link", { name: "Recreate" })).toHaveAttribute(
      "href",
      "/create/image?recreate=example&prompt=sun+%26+sea&model=Aquile+Image+2&aspect=9%3A16",
    );
  });

  it("keeps the card to one skeleton until the media is ready", () => {
    const { container } = render(<MediaCard item={item} />);

    expect(container.querySelector("[data-media-skeleton]")).not.toBeNull();

    fireEvent.load(screen.getByRole("img", { name: item.title }));

    expect(container.querySelector("[data-media-skeleton]")).toBeNull();
  });

  it("keeps the frame clean: no prompt, remix, details, title or model chrome", () => {
    render(<MediaCard item={item} />);

    fireEvent.load(screen.getByRole("img", { name: item.title }));

    expect(screen.queryByText(item.title)).not.toBeInTheDocument();
    expect(screen.queryByText(item.prompt)).not.toBeInTheDocument();
    expect(screen.queryByText(item.model)).not.toBeInTheDocument();
    expect(screen.queryByText("Remix")).not.toBeInTheDocument();
    expect(screen.queryByText("Details")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Image" })).not.toBeInTheDocument();
  });

  it("reveals the card when the media fails", () => {
    const { container } = render(<MediaCard item={item} />);

    fireEvent.error(screen.getByRole("img", { name: item.title }));

    expect(container.querySelector("[data-media-skeleton]")).toBeNull();
  });

  it("shows a heart only when the card can be liked", () => {
    const onFavoriteChange = vi.fn();
    const { rerender } = render(<MediaCard item={item} onFavoriteChange={onFavoriteChange} />);

    fireEvent.load(screen.getByRole("img", { name: item.title }));
    expect(screen.getByRole("button", { name: "Add to favorites" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add to favorites" })).toHaveAttribute("aria-pressed", "false");

    rerender(<MediaCard item={item} />);

    expect(screen.queryByRole("button", { name: "Add to favorites" })).not.toBeInTheDocument();
  });

  it("opens the full-screen viewer when the frame is clicked", async () => {
    render(
      <MediaViewerProvider>
        <MediaCard item={item} />
      </MediaViewerProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: `View ${item.title}` }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: item.title })).toBeInTheDocument();
  });

  it("keeps a liked heart visible when the card is not hovered", () => {
    render(<MediaCard item={item} favorite onFavoriteChange={vi.fn()} />);

    fireEvent.load(screen.getByRole("img", { name: item.title }));

    const heart = screen.getByRole("button", { name: "Remove from favorites" });

    expect(heart.parentElement).toHaveClass("opacity-100");
  });
});
