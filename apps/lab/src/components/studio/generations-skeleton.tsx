import type { GenerationMode } from "@/lib/catalog/types";
import { Skeleton } from "@/ui/skeleton";
import { STUDIO_COPY } from "./constants";
import { TakesGrid } from "./studio-takes";

export function GenerationsSkeleton({ mode }: { mode: GenerationMode }) {
  const {
    controls,
    preview: { output },
  } = STUDIO_COPY;
  const labels = [
    output.model,
    mode === "audio" ? controls.format : controls.resolution,
    mode !== "image" && controls.duration,
    mode !== "audio" && controls.aspectRatio,
    output.cost,
  ];
  return (
    <div aria-busy="true" data-preview-skeleton>
      <div className="flex min-w-0 flex-col gap-4 xl:relative xl:block xl:pr-[19rem]">
        <Skeleton className="aspect-[4/3] w-full rounded-lg xl:aspect-auto xl:h-[34rem]" />
        <div className="flex w-full flex-col gap-3 rounded-lg bg-surface p-4 xl:absolute xl:inset-y-0 xl:right-0 xl:w-72">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 flex-1 rounded-lg" />
            <Skeleton className="size-8 rounded-lg" />
            <Skeleton className="size-8 rounded-lg" />
          </div>
          <div>
            <p className="mb-1.5 text-label font-medium text-muted-foreground">{output.settings}</p>
            <div className="space-y-2 rounded-lg bg-surface-inset p-3">
              {labels.map(
                (label) =>
                  label && (
                    <div key={label} className="flex items-center justify-between text-label text-muted-foreground">
                      {label}
                      <Skeleton className="h-3 w-16 rounded" />
                    </div>
                  ),
              )}
            </div>
          </div>
          <div className="flex flex-1 flex-col">
            <p className="mb-1.5 text-label font-medium text-muted-foreground">{output.prompt}</p>
            <div className="flex-1 space-y-2 rounded-lg bg-surface-inset p-3">
              <Skeleton className="h-3 w-full rounded" />
              <Skeleton className="h-3 w-3/4 rounded" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-7">
        <TakesGrid loading />
      </div>
    </div>
  );
}
