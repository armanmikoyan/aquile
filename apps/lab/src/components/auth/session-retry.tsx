"use client";

import { Button } from "@/ui/button";
import { AUTH_COPY } from "./constants";
import { reloadPage } from "./utils";

export function SessionRetry() {
  return (
    <div role="alert" className="flex items-center justify-center gap-3 p-6 text-sm">
      {AUTH_COPY.unavailable}
      <Button type="button" onClick={reloadPage}>
        {AUTH_COPY.retry}
      </Button>
    </div>
  );
}
