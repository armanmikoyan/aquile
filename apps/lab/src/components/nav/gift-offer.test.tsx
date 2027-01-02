import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { GiftOffer } from "./gift-offer";

it("previews the top-up offer on hover without applying a discount", async () => {
  render(<GiftOffer />);
  fireEvent.pointerEnter(screen.getByRole("button", { name: "5% discount offer" }), { pointerType: "mouse" });
  const claim = await screen.findByRole("button", { name: "Claim 5% off" });
  await userEvent.click(claim);
  expect(screen.getByText(/No discount applied/)).toBeDisabled();
});
