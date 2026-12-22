import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testUser } from "@/test/fixtures/account";
import { SettingsAccountPane } from "./settings-account-pane";
import { SettingsAccountSkeleton, SettingsNotificationsSkeleton } from "./settings-skeleton";

describe("account pane", () => {
  it("shows the account email as read-only without a fake save action", () => {
    render(<SettingsAccountPane user={testUser} />);

    const email = screen.getByLabelText("Email");

    expect(email).toHaveValue(testUser.email);
    expect(email).toHaveAttribute("readonly");
    expect(screen.queryByRole("button", { name: /Save/ })).not.toBeInTheDocument();
  });

  it("renders placeholders when no user session is loaded", () => {
    render(<SettingsAccountPane user={null} />);

    expect(screen.getByLabelText("Email")).toHaveValue("");
    expect(screen.getAllByText("—")).toHaveLength(2);
  });

  it("renders matching loading skeletons for account and notifications", () => {
    const account = render(<SettingsAccountSkeleton />);
    expect(account.getByRole("heading", { name: "Account" })).toBeInTheDocument();
    expect(account.getByText("Email")).toBeInTheDocument();
    expect(account.container.querySelector("[aria-hidden='true']")).not.toBeNull();

    const notifications = render(<SettingsNotificationsSkeleton />);
    expect(notifications.getByRole("heading", { name: "Notifications" })).toBeInTheDocument();
    expect(notifications.container.querySelector("[aria-hidden='true']")).not.toBeNull();
    const placeholders = notifications.container.querySelectorAll(".skeleton-pulse");
    expect(placeholders.length).toBeGreaterThan(1);
    expect([...placeholders].every((node) => node.childElementCount === 0)).toBe(true);
  });
});
