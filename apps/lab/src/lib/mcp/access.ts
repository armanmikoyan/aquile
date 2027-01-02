import "server-only";
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";

export type Grant = { token: string; id: string; expires: number; limit: number };

function secret() {
  const key = process.env.MCP_GRANT_KEY;
  if (!key || !/^[a-f0-9]{64}$/i.test(key)) throw new Error("MCP grants are disabled.");
  return Buffer.from(key, "hex");
}

// Never expose the browser session or its refresh token to a connected client.
// One idempotency key per grant limits retries to the same paid job.
export function issueGrant(token: string, limit: number) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secret(), iv);
  const expires = Date.now() + 15 * 60_000;
  const grant: Grant = { token, limit, expires, id: randomUUID() };
  const data = Buffer.concat([cipher.update(JSON.stringify(grant)), cipher.final()]);
  return "aq_" + Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

export function openGrant(header: string): Grant | null {
  if (!/^Bearer aq_[\w-]+$/i.test(header)) return null;
  try {
    const data = Buffer.from(header.slice(10), "base64url");
    const cipher = createDecipheriv("aes-256-gcm", secret(), data.subarray(0, 12));
    cipher.setAuthTag(data.subarray(12, 28));
    const grant: Grant = JSON.parse(Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString());
    return grant.expires > Date.now() ? grant : null;
  } catch {
    return null;
  }
}
