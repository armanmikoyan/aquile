import { Skeleton } from "@/ui/skeleton";
export function GenerationsSkeleton() {
  return (
    <div aria-hidden data-preview-skeleton>
      <div className="flex min-w-0 flex-col gap-4 xl:relative xl:block xl:pr-[19rem]">
        <Skeleton className="aspect-[4/3] w-full rounded-lg xl:aspect-auto xl:h-[34rem]" />
        <Skeleton className="h-40 w-full rounded-lg xl:absolute xl:inset-y-0 xl:right-0 xl:h-[34rem] xl:w-72" />
      </div>
      <div className="mt-7">
        <Skeleton className="h-3 w-24 rounded" />
        <div className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="aspect-3/4 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
