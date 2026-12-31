"use client";

import { PageFallback } from "@/components/page-fallback";

export default function PageError({ retry }: { retry: () => void }) {
  return <PageFallback retry={retry} />;
}
