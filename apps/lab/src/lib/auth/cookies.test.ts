// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { cookieOptions } from "./cookies";

describe("auth cookie options", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("allows cookies over plain HTTP so login survives the redirect", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SITE_URL", "http://ec2-13-60-96-25.eu-north-1.compute.amazonaws.com");

    expect(cookieOptions(60).secure).toBe(false);
  });

  it("marks cookies secure when the public site uses HTTPS", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SITE_URL", "https://wildscape.ai");

    expect(cookieOptions(60).secure).toBe(true);
  });

  it("keeps the production default when SITE_URL is not configured", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SITE_URL", "");

    expect(cookieOptions(60).secure).toBe(true);
  });
});
