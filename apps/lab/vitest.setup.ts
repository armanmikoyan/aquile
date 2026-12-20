import "./src/test/mocks/fetch";

if (typeof window !== "undefined") {
  await import("@testing-library/jest-dom/vitest");
  await import("./src/test/setup/browser");
  await import("./src/test/mocks/navigation");
  await import("./src/test/setup/next");
  await import("./src/test/setup/motion");
  await import("./src/test/setup/cleanup");
}
