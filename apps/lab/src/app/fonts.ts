import { Zalando_Sans } from "next/font/google";

export const ZALANDO = Zalando_Sans({
  variable: "--font-zalando",
  subsets: ["latin"],
  // Next.js has no fallback metrics for Zalando Sans.
  adjustFontFallback: false,
  fallback: ["Arial", "sans-serif"],
});
