import { Suspense, type ReactNode } from "react";
import { ExploreKindProvider } from "@/components/explore/explore-kind";
export default function ExploreLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <ExploreKindProvider>{children}</ExploreKindProvider>
    </Suspense>
  );
}
