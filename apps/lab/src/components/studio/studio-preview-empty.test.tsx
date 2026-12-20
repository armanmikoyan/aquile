import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StudioPreviewEmpty } from "./studio-preview-empty";

describe("StudioPreviewEmpty", () => {
  it("illustrates the text to image workflow without loading videos", () => {
    const { container } = render(<StudioPreviewEmpty mode="image" task="text_to_image" taskLabel="Text to Image" />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getAllByText(/A red fox in fresh snow/)).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Pause walkthrough" }));
    expect(screen.getByRole("button", { name: "Play walkthrough" })).toBeVisible();
    expect(screen.getByText(/Pick a model/)).toBeVisible();
    expect(screen.getByText(/Review your image/)).toBeVisible();
    expect(screen.getByRole("img", { name: /red fox/ })).toBeVisible();
    const steps = screen.getAllByRole("listitem");
    expect(steps[0].querySelector("img")).toBeNull();
    expect(steps[1].querySelector("img")).toBeNull();
    expect(container.querySelector("video")).toBeNull();
  });

  it("types, pauses, reveals the result and restarts", () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(<StudioPreviewEmpty mode="image" task="text_to_image" />);
      const image = screen.getByRole("img", { name: /red fox/ });
      const advance = (ticks: number) =>
        act(() => {
          vi.advanceTimersByTime(ticks * 60);
        });
      expect(image).toHaveClass("opacity-0");
      advance(30);
      expect(screen.getByText("A red fox")).toBeVisible();
      fireEvent.click(screen.getByRole("button", { name: "Pause walkthrough" }));
      advance(90);
      expect(screen.getByText("A red fox")).toBeVisible();
      fireEvent.click(screen.getByRole("button", { name: "Play walkthrough" }));
      expect(screen.getByText("Seedream 4.0")).toBeVisible();
      advance(30);
      expect(screen.getByText("16:9")).toBeVisible();
      advance(5);
      expect(screen.getByText("Queuing…")).toBeVisible();
      expect(image).toHaveClass("opacity-0");
      advance(35);
      expect(screen.getByText("4K")).toBeVisible();
      expect(image).not.toHaveClass("opacity-0");
      advance(106);
      expect(image).toHaveClass("opacity-0");
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("drops the reference, configures the edit, types and generates before revealing the new image", () => {
    vi.useFakeTimers();
    try {
      const { container, unmount } = render(<StudioPreviewEmpty mode="image" task="image_to_image" />);
      const source = screen.getByRole("img", { name: /northern lights/ });
      const result = screen.getByRole("img", { name: /golden sunset/ });
      const advance = (ticks: number) =>
        act(() => {
          vi.advanceTimersByTime(ticks * 60);
        });
      expect(container.querySelector("video")).toBeNull();
      expect(source.parentElement).toHaveClass("scale-50");
      advance(20);
      expect(screen.getByText("Drop image here")).toBeVisible();
      advance(35);
      expect(source.parentElement).not.toHaveClass("scale-50");
      expect(screen.getByText("Seedream 4.0")).toBeVisible();
      advance(9);
      advance(120);
      expect(screen.getByText("Turn this")).toBeVisible();
      expect(result).toHaveClass("opacity-0");
      advance(70);
      expect(screen.getByText("Queuing…")).toBeVisible();
      advance(10);
      expect(result).not.toHaveClass("opacity-0");
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("adds two references in sequence and combines them only in Image Studio", () => {
    vi.useFakeTimers();
    try {
      const { container, rerender, unmount } = render(<StudioPreviewEmpty mode="image" task="reference_image" />);
      const advance = (ticks: number) =>
        act(() => {
          vi.advanceTimersByTime(ticks * 60);
        });
      const fox = screen.getByRole("img", { name: /northern lights/ });
      const forest = screen.getByAltText(/snowy birch forest/);
      const result = screen.getByRole("img", { name: /fox crossing a snowy forest trail/ });
      expect(container.querySelector("video")).toBeNull();
      expect(forest.parentElement?.parentElement).toHaveClass("invisible");
      advance(15);
      expect(fox.parentElement).toHaveClass("scale-60");
      advance(4);
      expect(screen.getByText("The fox in")).toBeVisible();
      advance(1);
      expect(screen.getByText("Attached references")).toBeVisible();
      expect(screen.getByText("@")).toBeVisible();
      expect(fox.parentElement).toHaveClass("scale-100");
      advance(14);
      expect(forest.parentElement?.parentElement).not.toHaveClass("invisible");
      advance(18);
      expect(screen.getAllByText("@Image 1")).toHaveLength(3);
      expect(forest.parentElement).toHaveClass("scale-60");
      advance(18);
      expect(forest.parentElement).toHaveClass("scale-100");
      expect(container.querySelector(".border-dashed")).toBeNull();
      expect(screen.queryByText("Seedream 4.0")).not.toBeInTheDocument();
      advance(18);
      expect(screen.getByText("@")).toBeVisible();
      advance(30);
      expect(screen.getAllByText("@Image 2")).toHaveLength(3);
      expect(result).toHaveClass("opacity-0");
      advance(60);
      expect(result).not.toHaveClass("opacity-0");
      rerender(<StudioPreviewEmpty mode="video" task="reference_image" />);
      expect(container.querySelectorAll("video")).toHaveLength(3);
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("uses the audio guide and speech title without a task", () => {
    const { container } = render(<StudioPreviewEmpty mode="audio" task={null} />);

    expect(screen.getByText("Text to Speech")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("uses the task guide and a generic title for video without a label", () => {
    const { container } = render(<StudioPreviewEmpty mode="video" task="text_to_video" />);

    expect(screen.getByText("Start creating")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("prefers an explicit task label", () => {
    render(<StudioPreviewEmpty mode="audio" task="text_to_music" taskLabel="Custom Voice" />);

    expect(screen.getByText("Custom Voice")).toBeInTheDocument();
  });
});
