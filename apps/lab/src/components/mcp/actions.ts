"use server";

import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { readSession } from "@/lib/auth/session";
import { issueGrant } from "@/lib/mcp/access";

export async function createGrant(cents: number) {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents > 10000) return { error: "Choose a limit from $0 to $100." };
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = await readSession();
  if (!token || !user || typeof user === "string") return { error: "Sign in to connect your account." };
  try {
    return { key: issueGrant(token, cents * 10000) };
  } catch {
    return { error: "Account access is unavailable. Public tools still work." };
  }
}
