"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/ui/button";
import { BILLING_COPY } from "./constants";

export function BillingReadError({ message }: { message: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-4">
      <p role="alert" className="text-sm text-muted-foreground">
        {message}
      </p>
      <Button
        variant="quiet"
        size="xs"
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {BILLING_COPY.retry}
      </Button>
    </div>
  );
}
