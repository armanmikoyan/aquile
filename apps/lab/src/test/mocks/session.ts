import { resetSessionCache } from "@/components/auth/hooks";
import { beforeEach } from "vitest";
import { fetchMock, rejectRequest } from "./fetch";

beforeEach(() => {
  resetSessionCache();
  fetchMock.mockImplementation(async (input) => {
    if (String(input) === "/api/auth/session") return Response.json({ user: null });
    if (String(input) === "/api/auth/sign-out") return new Response(null, { status: 204 });
    return rejectRequest(input);
  });
});
