import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Trace the workspace root so the standalone server carries the monorepo's
  // hoisted dependencies. Without this Next stops at apps/lab and misses them.
  output: "standalone",
  transpilePackages: ["@aquile/site-content"],
  // Keep request-time renders on the same public origin as the built HTML.
  env: { STATIC_ASSETS_HOST: process.env.STATIC_ASSETS_HOST ?? "" },
  outputFileTracingRoot: path.join(__dirname, "../.."),
  experimental: {
    // Keep Docker development rebuilds independent of stale compiler snapshots.
    ...(process.env.WATCHPACK_POLLING === "true" ? { turbopackFileSystemCacheForDev: false } : {}),
    // Keep security-upgrade reminders on for future `next dev` / `next build`.
    agentUpgrade: "security",
    // Keep recently visited routes in the client cache so back/forward and
    // repeat navigations render without another round trip.
    staleTimes: {
      dynamic: 30,
      static: 300,
    },
    // Ship only the motion modules each component imports.
    optimizePackageImports: ["motion"],
  },
  // Keep the conventional root favicon URL working while the asset lives with
  // the rest of the brand files.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/brand/favicon.ico" }];
  },
  // Settings is a set of tab pages; the bare path lands on the account tab.
  async redirects() {
    return [
      {
        source: "/settings",
        destination: "/settings/account",
        permanent: false,
      },
    ];
  },
  // Model vendor logos come from Runware. Shared site media comes from the
  // static bucket's public domain (r2.dev or STATIC_ASSETS_HOST); user media
  // uses signed R2 links.
  images: {
    qualities: [75, 90],
    remotePatterns: [
      new URL("https://assets.runware.ai/**"),
      { protocol: "https", hostname: "**.r2.cloudflarestorage.com" },
      { protocol: "https", hostname: "**.r2.dev" },
      ...(process.env.STATIC_ASSETS_HOST
        ? [{ protocol: "https" as const, hostname: process.env.STATIC_ASSETS_HOST }]
        : []),
    ],
    formats: ["image/webp", "image/avif"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  poweredByHeader: false,
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  cacheComponents: true,
  agentRules: false,
  // The floating dev badge overlaps content in the bottom-left rail.
  devIndicators: false,
  partialPrefetching: true,
  // The dev server blocks cross-origin requests for its own JS/CSS by default,
  // which makes a phone on the LAN paint the page but never hydrate (no taps,
  // no animation). Next rejects a bare "*", so allow every host shape instead.
  // Development only — production is unaffected.
  allowedDevOrigins: ["*.*", "*.*.*", "*.*.*.*", "*.local"],
};

export default nextConfig;
