"use client";

import { Link } from "@/components/link";
import { SignInIcon as LogIn, WarningIcon as TriangleAlert } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { STUDIO_COPY } from "./constants";
import type { StudioScopedProps } from "./types";

export function StudioOutputStatus({ studio }: StudioScopedProps) {
  const { submission, resetSubmission, submit } = studio;

  if (submission.status !== "error" && submission.status !== "signin") {
    return null;
  }

  const title = submission.status === "signin" ? STUDIO_COPY.queue.signInTitle : STUDIO_COPY.queue.errorTitle;

  return (
    <div className="mt-4 rounded-lg bg-surface-inset p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-hover text-muted-foreground">
          {submission.status === "signin" ? (
            <LogIn weight="bold" className="size-4" />
          ) : (
            <TriangleAlert weight="bold" className="size-4" />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium">{title}</p>
          <p className="mt-1 text-2xs leading-relaxed text-muted-foreground">
            {submission.status === "signin" ? STUDIO_COPY.queue.signInBody : submission.message}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        <Button
          variant="outline"
          className="h-8 rounded-lg border-transparent bg-surface-hover hover:bg-surface-hover"
          onClick={resetSubmission}
        >
          {STUDIO_COPY.queue.keepDirecting}
        </Button>
        {submission.status === "signin" ? (
          <Button asChild size="cta-xs">
            <Link href="/login">{STUDIO_COPY.queue.signIn}</Link>
          </Button>
        ) : (
          <Button size="cta-xs" onClick={() => void submit()}>
            {STUDIO_COPY.queue.retry}
          </Button>
        )}
      </div>
    </div>
  );
}
