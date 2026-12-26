import { totalmem } from "node:os";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "server-only": "next/dist/compiled/server-only/empty.js",
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "~": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    // Keep concurrent jsdom instances within a laptop memory budget.
    maxWorkers: totalmem() <= 8 * 1024 ** 3 ? 1 : process.env.CI ? undefined : 3,
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "./coverage",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.d.ts",
        "src/**/*.test.{ts,tsx}",
        "src/e2e/**",
        "vitest.*.{ts,tsx}",
        "src/ui/**",
        // Route files are thin Next.js glue: they compose features and export
        // metadata. Feature behaviour is covered where it lives, in
        // src/components, src/motion and the data modules.
        "src/app/**",
        // Test-only fixtures.
        "src/test/**",
      ],
      // Floors sit just under today's numbers: enough to catch a regression
      // during the restructure without failing on unrelated churn.
      thresholds: {
        statements: 85,
        branches: 83,
        functions: 80,
        lines: 87,
      },
    },
  },
});
