import { afterEach, expect, it, vi } from "vitest";
import { connectInfra } from "./index";
import * as database from "./database";

vi.mock("./database", () => ({ connect: vi.fn() }));

afterEach(() => vi.unstubAllEnvs());

it("stops startup before connecting to a mismatched database", async () => {
  vi.stubEnv("DATABASE_URL", "postgres://postgres@db.other.supabase.co/postgres");
  vi.stubEnv("SUPABASE_URL", "https://dev.supabase.co");

  await expect(connectInfra()).rejects.toThrow(/same Supabase project/);
  expect(database.connect).not.toHaveBeenCalled();
});
