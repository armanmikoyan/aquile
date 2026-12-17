import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StudioPreviewEmpty } from "./studio-preview-empty";

describe("StudioPreviewEmpty", () => {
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
