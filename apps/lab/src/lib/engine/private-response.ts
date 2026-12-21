import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";

export function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export function privateRead(request: NextRequest, read: (params: URLSearchParams) => Promise<Response>) {
  if (!request.cookies.get(SESSION_COOKIE)?.value)
    return reply({ ok: false, status: 401, message: "Sign in required." }, 401);
  return read(request.nextUrl.searchParams);
}
