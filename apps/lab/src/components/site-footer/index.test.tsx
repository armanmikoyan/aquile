import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testModels } from "@/test/fixtures/catalog";
import { SiteFooter } from ".";

describe("site footer", () => {
  it("links to the studio areas", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: /Video studio/ })).toHaveAttribute("href", "/create/video");
    expect(screen.getByRole("link", { name: /Image studio/ })).toHaveAttribute("href", "/create/image");
    expect(screen.getByRole("link", { name: /Audio studio/ })).toHaveAttribute("href", "/create/audio");
    expect(screen.getByRole("link", { name: /Billing/ })).toHaveAttribute("href", "/settings/billing");
  });

  it("lists the provided models by media type", () => {
    render(<SiteFooter models={testModels} />);

    expect(screen.getByText("Video models")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aquile Motion 2" })).toHaveAttribute(
      "href",
      "/create/video?model=aquile-motion-2",
    );
    expect(screen.getByRole("link", { name: "Aquile Image 2" })).toHaveAttribute(
      "href",
      "/create/image?model=aquile-image-2",
    );
    expect(screen.getByRole("link", { name: "Aquile Voice" })).toHaveAttribute(
      "href",
      "/create/audio?model=aquile-voice",
    );
  });

  it("does not promise credits that expire", () => {
    const { container } = render(<SiteFooter />);
    expect(container.textContent).toMatch(/no expiring balance/i);
    expect(container.textContent).not.toMatch(/credit/i);
  });
});
