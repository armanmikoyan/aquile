// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { publicOrigin } from "./origin";

function request() {
  return new NextRequest("http://internal:3000/login");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("public origin", () => {
  it("uses the configured site URL without a trailing slash", () => {
    vi.stubEnv("SITE_URL", "https://wildscape.ai/");

    expect(publicOrigin(request())).toBe("https://wildscape.ai");
  });

  it("falls back to the request origin when SITE_URL is missing", () => {
    vi.stubEnv("SITE_URL", "");

    expect(publicOrigin(request())).toBe("http://internal:3000");
  });
});
