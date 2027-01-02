import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testModels } from "@/test/fixtures/catalog";
import { SiteFooter } from ".";

describe("site footer", () => {
  it("links to the studio areas", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: /Video studio/ })).toHaveAttribute("href", "/studio/video");
    expect(screen.getByRole("link", { name: /Image studio/ })).toHaveAttribute("href", "/studio/image");
    expect(screen.getByRole("link", { name: /Audio studio/ })).toHaveAttribute("href", "/studio/audio");
    expect(screen.getByRole("link", { name: /Billing/ })).toHaveAttribute("href", "/settings/billing");
  });

  it("lists the provided models by media type", () => {
    render(<SiteFooter models={testModels} />);

    expect(screen.getByText("Video models")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aquile Motion 2" })).toHaveAttribute(
      "href",
      "/studio/video?model=aquile-motion-2",
    );
    expect(screen.getByRole("link", { name: "Aquile Image 2" })).toHaveAttribute(
      "href",
      "/studio/image?model=aquile-image-2",
    );
    expect(screen.getByRole("link", { name: "Aquile Voice" })).toHaveAttribute(
      "href",
      "/studio/audio?model=aquile-voice",
    );
  });

  it("does not promise credits that expire", () => {
    const { container } = render(<SiteFooter />);
    expect(container.textContent).toMatch(/no expiring balance/i);
    expect(container.textContent).not.toMatch(/credit/i);
  });
});
