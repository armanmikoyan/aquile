import { afterEach, expect, it, vi } from "vitest";
import { assertDatabaseTarget, generationConcurrency, generationProvider, paymentEnvironment } from "./runtime";

afterEach(() => vi.unstubAllEnvs());

const hostedAuth = "https://shared.supabase.co";
const pooledDatabase = "postgres://postgres.shared@eu.pooler.supabase.com/postgres";
const directDatabase = "postgres://postgres@db.shared.supabase.co/postgres";

it.each([false, true])("allows matching hosted endpoints with production=%s", (production) => {
  assertDatabaseTarget(pooledDatabase, hostedAuth, production);
  assertDatabaseTarget(directDatabase, hostedAuth, production);
});

it.each([false, true])("rejects mismatched hosted endpoints with production=%s", (production) => {
  const otherAuth = "https://other.supabase.co";

  expect(() => assertDatabaseTarget(pooledDatabase, otherAuth, production)).toThrow(/same Supabase project/);
  expect(() => assertDatabaseTarget(directDatabase, otherAuth, production)).toThrow(/same Supabase project/);
});

it("accepts local Supabase only in development", () => {
  const database = "postgres://localhost/postgres";
  const auth = "http://127.0.0.1";

  assertDatabaseTarget(database, auth, false);
  expect(() => assertDatabaseTarget(database, auth, true)).toThrow(/same Supabase project/);
  expect(() => assertDatabaseTarget(database, hostedAuth, false)).toThrow(/same Supabase project/);
});

it("keeps paid inference out of development even with a key", () => {
  vi.stubEnv("GENERATION_PROVIDER", undefined);
  vi.stubEnv("RUNWARE_API_KEY", "fixture");
  expect(generationProvider(false)).toBe("fake");
  expect(generationProvider(true)).toBe("runware");
  vi.stubEnv("GENERATION_PROVIDER", "runware");
  expect(() => generationProvider(false)).toThrow();
  vi.stubEnv("GENERATION_PROVIDER", "fake");
  expect(() => generationProvider(true)).toThrow();
});

it("rejects mixed Paddle credentials", () => {
  vi.stubEnv("PADDLE_ENVIRONMENT", "sandbox");
  vi.stubEnv("PADDLE_API_KEY", "pdl_sdbx_example");
  expect(paymentEnvironment(false)).toBe("sandbox");
  expect(() => paymentEnvironment(true)).toThrow();
  vi.stubEnv("PADDLE_API_KEY", "pdl_live_example");
  expect(() => paymentEnvironment(false)).toThrow();
  vi.stubEnv("PADDLE_ENVIRONMENT", "production");
  expect(paymentEnvironment(true)).toBe("production");
});

it("defaults to three concurrent generations", () => {
  vi.stubEnv("GENERATION_CONCURRENCY", undefined);

  expect(generationConcurrency()).toBe(3);
});

it.each([1, 32])("allows %i concurrent generations", (slots) => {
  vi.stubEnv("GENERATION_CONCURRENCY", String(slots));

  expect(generationConcurrency()).toBe(slots);
});

it.each(["", "0", "33", "2.5", "3jobs"])("rejects invalid concurrency %j", (value) => {
  vi.stubEnv("GENERATION_CONCURRENCY", value);

  expect(generationConcurrency).toThrow(/GENERATION_CONCURRENCY/);
});
