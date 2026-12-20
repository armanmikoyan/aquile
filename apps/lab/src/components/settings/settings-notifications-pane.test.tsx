import { markNotificationReadMock } from "@/test/mocks/notifications";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { testNotifications } from "@/test/fixtures/account";
import { SettingsNotificationsPane } from "./settings-notifications-pane";

describe("notifications pane", () => {
  it("marks each notification read or unread and updates on click", async () => {
    render(<SettingsNotificationsPane notifications={testNotifications} />);

    expect(screen.getAllByText("Unread")).toHaveLength(1);
    expect(screen.getAllByText("Read")).toHaveLength(2);
    expect(screen.getByText("Generation failed")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /gen_1/ }));

    expect(screen.queryByText("Unread")).not.toBeInTheDocument();
    expect(screen.getAllByText("Read")).toHaveLength(3);
    expect(markNotificationReadMock).toHaveBeenCalledWith("ntf_1");
  });

  it("renders an empty message when there are no notifications", () => {
    render(<SettingsNotificationsPane notifications={[]} />);

    expect(screen.getByText("No notifications yet.")).toBeInTheDocument();
  });
});
