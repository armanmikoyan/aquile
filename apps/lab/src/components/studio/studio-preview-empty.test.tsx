import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StudioPreviewEmpty } from "./studio-preview-empty";

vi.unmock("motion/react");

describe("StudioPreviewEmpty", () => {
  it("pairs each image with its prompt and restarts rotation after selection", () => {
    vi.useFakeTimers();
    try {
      render(<StudioPreviewEmpty mode="image" task="text_to_image" />);
      expect(screen.getByText(/astronaut in orange/)).toBeVisible();
      act(() => vi.advanceTimersByTime(900));
      expect(screen.getByText(/white starship/)).toBeVisible();
      act(() => vi.advanceTimersByTime(1200));
      fireEvent.click(screen.getByRole("button", { name: "Example 3" }));
      act(() => vi.advanceTimersByTime(1799));
      expect(screen.getByText(/white android/)).toBeVisible();
      expect(screen.getAllByRole("button", { name: /^Example / })).toHaveLength(3);
      act(() => vi.advanceTimersByTime(1));
      expect(screen.getByText(/astronaut in orange/)).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps manual selections paused until the carousel resumes", () => {
    vi.useFakeTimers();
    try {
      render(<StudioPreviewEmpty mode="image" task="text_to_image" />);
      fireEvent.click(screen.getByRole("button", { name: "Pause carousel" }));
      act(() => vi.advanceTimersByTime(3000));
      expect(screen.getByText(/astronaut in orange/)).toBeVisible();
      fireEvent.click(screen.getByRole("button", { name: "Example 2" }));
      act(() => vi.advanceTimersByTime(2500));
      expect(screen.getByText(/white starship/)).toBeVisible();
      fireEvent.click(screen.getByRole("button", { name: "Resume carousel" }));
      act(() => vi.advanceTimersByTime(1800));
      expect(screen.getByText(/white android/)).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it("centers either side image and advances when the center is clicked", () => {
    render(<StudioPreviewEmpty mode="image" task="text_to_image" />);
    const example = (number: number) => screen.getByRole("button", { name: `Example ${number}` });
    for (const [clicked, centered] of [
      [3, 3],
      [1, 1],
      [1, 2],
    ]) {
      fireEvent.click(example(clicked));
      const active = example(centered);
      expect(active).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByText(`“${active.querySelector("img")!.alt}”`)).toBeVisible();
    }
  });

  it("places one detail per drag and yields to manual selection", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<StudioPreviewEmpty mode="image" task="image_to_image" />);
      const images = container.querySelectorAll("img");
      images.forEach((image) => fireEvent.load(image));
      const button = (name: string) => screen.getByRole("button", { name });
      act(() => vi.advanceTimersByTime(1200));
      expect(container.querySelectorAll("img")).toHaveLength(images.length + 1);
      act(() => vi.advanceTimersByTime(1200));
      expect(button("Halo")).toHaveAttribute("aria-pressed", "true");
      fireEvent.click(button("Pod"));
      act(() => vi.advanceTimersByTime(6000));
      expect(button("Bonsai")).toHaveAttribute("aria-pressed", "false");
      expect(button("Pod")).toHaveAttribute("aria-pressed", "true");
    } finally {
      vi.useRealTimers();
    }
  });
  it("holds the completed room after one walkthrough", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<StudioPreviewEmpty mode="image" task="image_to_image" />);
      container.querySelectorAll("img").forEach((image) => fireEvent.load(image));
      act(() => vi.advanceTimersByTime(1200 * 8));
      act(() => vi.advanceTimersByTime(1200 * 4));
      for (const name of ["Halo", "Bonsai", "Pod", "Hologram"]) {
        expect(screen.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps room details independent of zoom and reset", () => {
    render(<StudioPreviewEmpty mode="image" task="image_to_image" />);
    const button = (name: string) => screen.getByRole("button", { name });
    fireEvent.click(button("Pod"));
    fireEvent.click(button("Zoom Hologram"));
    expect(button("Hologram")).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button("Hologram"));
    fireEvent.click(button("Zoom out"));
    fireEvent.click(button("Pod"));
    expect(button("Pod")).toHaveAttribute("aria-pressed", "false");
    expect(button("Hologram")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button("Reset room"));
    expect(button("Hologram")).toHaveAttribute("aria-pressed", "false");
  });
  it("allows comparing the portrait only in Image Studio", () => {
    const { container, rerender } = render(<StudioPreviewEmpty mode="image" task="upscale" />);
    const slider = screen.getByRole("slider", { name: "Compare original and AI-enhanced example" });
    fireEvent.change(slider, { target: { value: "71" } });
    expect(slider).toHaveValue("71");
    expect(screen.queryByRole("button", { name: /walkthrough/i })).toBeNull();
    const divider = slider.previousElementSibling?.firstElementChild;
    expect(divider).toHaveStyle({ opacity: "1" });
    for (const value of ["0", "100"]) {
      fireEvent.change(slider, { target: { value } });
      expect(divider).toHaveStyle({ opacity: "0" });
      expect(divider?.nextElementSibling).toBeVisible();
    }
    rerender(<StudioPreviewEmpty mode="video" task="reference_image" />);
    expect(container.querySelectorAll("video")).toHaveLength(3);
  });
  it("uses the audio guide and speech title without a task", () => {
    const { container } = render(<StudioPreviewEmpty mode="audio" task={null} />);

    expect(screen.getByText("Text to Speech")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("uses the task guide and a generic title for video without a label", () => {
    const { container } = render(<StudioPreviewEmpty mode="video" task="text_to_video" />);

    expect(screen.getByText("Start creating")).toBeInTheDocument();
    expect(container.querySelectorAll("video")).toHaveLength(1);
    const clip = () => container.querySelector("video")!;
    expect(clip()).toHaveAttribute("src", "/studio/guides/portal.mp4");
    expect(clip().muted).toBe(true);
    expect(clip().loop).toBe(false);
    fireEvent.ended(clip());
    expect(clip()).toHaveAttribute("src", "/studio/guides/flyby.mp4");
    expect(screen.getByText(/white starship from behind/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Pause video examples" }));
    fireEvent.click(screen.getByRole("button", { name: "Neon example" }));
    expect(clip()).toHaveAttribute("src", "/studio/guides/neon.mp4");
    expect(screen.getByText(/android turns its head/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Play video examples" }));
    fireEvent.ended(clip());
    expect(screen.getByRole("button", { name: "Portal example" })).toHaveAttribute("aria-pressed", "true");
  });

  it("prefers an explicit task label", () => {
    render(<StudioPreviewEmpty mode="audio" task="text_to_music" taskLabel="Custom Voice" />);

    expect(screen.getByText("Custom Voice")).toBeInTheDocument();
  });
});
