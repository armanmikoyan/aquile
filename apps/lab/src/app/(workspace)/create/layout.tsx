import { Suspense, type ReactNode } from "react";
import { loadStudioLibrary } from "@/components/studio/library";
import { StudioLibraryProvider } from "@/components/studio/studio-route";
import { StudioSkeleton } from "@/components/studio/studio-skeleton";

async function Library({ children }: { children: ReactNode }) {
  const library = await loadStudioLibrary();
  return <StudioLibraryProvider value={library}>{children}</StudioLibraryProvider>;
}

export default function CreateLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<StudioSkeleton />}>
      <Library>{children}</Library>
    </Suspense>
  );
}
