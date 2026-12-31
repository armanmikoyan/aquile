import { PageFallback } from "@/components/page-fallback";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return <PageFallback missing />;
}
