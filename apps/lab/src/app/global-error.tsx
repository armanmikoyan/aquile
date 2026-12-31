"use client";

import { PageFallback } from "@/components/page-fallback";
import { ZALANDO } from "./fonts";
import "./globals.css";

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en" className={`dark ${ZALANDO.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <title>Unable to load Aquile.ai</title>
        <PageFallback retry={retry} />
      </body>
    </html>
  );
}
