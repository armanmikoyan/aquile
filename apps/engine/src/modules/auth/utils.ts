import type { Request } from "express";
import type { SupabaseUser } from "@/infra/supabase/types";
import { badRequest, isRecord } from "@/shared/utils";
import type { AuthSubject, SessionUser, SessionCredentials } from "./types";

export function parseSessionCredentials(body: unknown): SessionCredentials {
  const { credential, nonce, email, token } = isRecord(body) ? body : {};
  if (credential !== undefined) {
    if (typeof credential !== "string" || !credential || typeof nonce !== "string" || !nonce)
      throw badRequest("A Google credential and nonce are required.");
    return { credential, nonce };
  }
  if (typeof email !== "string" || !email.trim() || typeof token !== "string" || !token.trim())
    throw badRequest("An email and code are required.");
  return { email: email.trim(), token: token.trim() };
}

export function bearer(request: Request): string | null {
  const [scheme, token] = (request.header("authorization") ?? "").split(" ");

  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

export function toSessionUser(id: string, email?: string, avatarUrl?: string | null): SessionUser {
  return { id, email: email ?? null, avatarUrl: avatarUrl ?? null };
}

/**
 * The Supabase subject is the application user id, so a verified identity
 * becomes the subject `ensureUser` works from by renaming its id and carrying
 * the two facts a profile mirrors.
 */
export function toAuthSubject(user: SupabaseUser): AuthSubject {
  return { authSubject: user.id, email: user.email, avatarUrl: user.avatarUrl };
}
