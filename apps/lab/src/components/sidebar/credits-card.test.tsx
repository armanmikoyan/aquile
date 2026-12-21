import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { CreditsCard } from "./credits-card";

it("shows outstanding debt without filling any dots and distinguishes unavailable data from zero", () => {
  const { container, rerender } = render(<CreditsCard balance={-0.002} />);
  expect(screen.getByText("-$0.002 left")).toBeInTheDocument();
  expect(container.querySelector("[data-filled]")).toBeNull();
  rerender(<CreditsCard balance={Number.NaN} />);
  expect(screen.queryByText("$0.00 left")).not.toBeInTheDocument();
  expect(container.querySelector("[data-credit-row]")).toBeNull();
  rerender(<CreditsCard balance={0} />);
  expect(screen.getByText("$0.00 left")).toBeInTheDocument();
});
