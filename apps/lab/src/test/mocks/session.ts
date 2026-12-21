import { resetSessionCache } from "@/components/auth/hooks";
import { beforeEach } from "vitest";
import { fetchMock, rejectRequest } from "./fetch";

beforeEach(() => {
  resetSessionCache();
  fetchMock.mockImplementation(async (input, init) => {
    if (String(input) === "/api/auth/session")
      return init?.method === "DELETE" ? new Response(null, { status: 204 }) : Response.json({ user: null });
    return rejectRequest(input);
  });
});
