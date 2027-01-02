import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { McpSetup } from ".";
import { createGrant } from "./actions";
vi.mock("./actions", () => ({ createGrant: vi.fn() }));
vi.mock("@/components/auth/hooks", () => ({
  useLoginHref: () => "/login",
  useSessionUser: () => ({ user: { id: "test" } }),
}));
it("switches clients and keeps generated keys out of setup snippets", async () => {
  vi.mocked(createGrant).mockResolvedValue({ key: "private-example" });
  const user = userEvent.setup();
  render(<McpSetup />);
  expect(screen.getByLabelText("MCP server URL")).toHaveValue(window.location.origin + "/api/mcp");
  await user.click(screen.getByRole("tab", { name: "OpenAI" }));
  expect(screen.getByText(/codex mcp add/)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Create read-only key" }));
  expect(createGrant).toHaveBeenCalledWith(0);
  expect(await screen.findByLabelText("Private MCP key")).toHaveValue("private-example");
  expect(screen.getByText(/codex mcp add/)).toHaveTextContent("--bearer-token-env-var AQUILE_MCP_KEY");
  expect(document.body.textContent).not.toContain("private-example");
});
