import "@/test/mocks/session";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fetchMock } from "@/test/mocks/fetch";
import { routerMock, setPathname } from "@/test/mocks/navigation";
import { AuthGate } from "./auth-gate";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("auth gate", () => {
  it("automatically retries without sending an unverified visitor to login", async () => {
    setPathname("/settings/account");
    fetchMock.mockResolvedValueOnce(json({}, 503)).mockResolvedValueOnce(json({ user: { id: "user-1" } }));
    render(<AuthGate>Account settings</AuthGate>);
    expect(await screen.findByRole("status")).toBeInTheDocument();
    expect(screen.queryByText("Account settings")).not.toBeInTheDocument();
    expect(await screen.findByText("Account settings", {}, { timeout: 2000 })).toBeInTheDocument();
    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it("redirects a signed-out visitor and hides the content", async () => {
    setPathname("/settings/account");
    render(
      <AuthGate>
        <p>Account settings</p>
      </AuthGate>,
    );

    expect(screen.queryByText("Account settings")).not.toBeInTheDocument();
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith("/login?next=%2Fsettings%2Faccount"));
  });

  it("renders the content for a signed-in visitor", async () => {
    fetchMock.mockResolvedValueOnce(json({ user: { id: "user-1", email: "arman@aquile.ai" } }));
    render(
      <AuthGate>
        <p>Account settings</p>
      </AuthGate>,
    );

    expect(await screen.findByText("Account settings")).toBeInTheDocument();
  });
});
