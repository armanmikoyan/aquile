import type { Ref } from "react";
import { Button } from "@/ui/button";
import { ASSETS_COPY } from "./constants";
import type { MediaPageRetryProps } from "./types";

export function MediaPageRetry({ onRetry }: MediaPageRetryProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 py-4">
      <p role="alert" className="text-sm text-muted-foreground">
        {ASSETS_COPY.pageFailed}
      </p>
      <Button variant="subtle" size="cta-xs" onClick={onRetry}>
        {ASSETS_COPY.retry}
      </Button>
    </div>
  );
}

export function MediaPageSentinel({ loading, sentinelRef }: { loading: boolean; sentinelRef: Ref<HTMLDivElement> }) {
  return (
    <div ref={sentinelRef} aria-busy={loading} className="grid h-8 place-items-center">
      {loading ? (
        <span role="status" className="text-xs text-muted-foreground">
          Loading more…
        </span>
      ) : null}
    </div>
  );
}
