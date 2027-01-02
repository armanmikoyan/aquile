"use client";

import { Link } from "@/components/link";
import { Button } from "@/ui/button";
import { STUDIO_COPY } from "./constants";
import { StudioCost } from "./studio-cost";
import type { StudioScopedProps } from "./types";

export function StudioCostFooter({
  studio,
}: StudioScopedProps<
  | "activeRenderCount"
  | "catalogPending"
  | "unavailable"
  | "consent"
  | "cost"
  | "sourceError"
  | "inputs"
  | "maxRenders"
  | "mode"
  | "promptError"
  | "promptRequired"
  | "submission"
  | "submit"
  | "task"
  | "taskFields"
  | "taskSlots"
  | "validation"
>) {
  const requirements: boolean[] = [];

  if (studio.promptRequired) {
    requirements.push(!studio.promptError);
  }

  for (const slot of studio.taskSlots) {
    if (slot.min > 0) {
      requirements.push(studio.inputs.filter((input) => input.role === slot.role).length >= slot.min);
    }
  }

  if (studio.taskFields.consent) requirements.push(studio.consent);

  const done = requirements.filter(Boolean).length;
  const showProgress = studio.validation.version > 0 && done < requirements.length;
  const showFunds = studio.submission.status === "funds";
  const atLimit = studio.activeRenderCount >= studio.maxRenders;

  return (
    <div className="shrink-0 bg-surface max-lg:bg-surface-raised px-3 sm:px-4 pt-2 pb-[max(.75rem,var(--safe-bottom))] lg:p-4">
      {studio.validation.prompt && studio.promptError ? (
        <p role="alert" className="mb-2 text-label text-danger">
          {studio.promptError}
        </p>
      ) : null}
      {studio.sourceError ? (
        <p role="alert" className="mb-2 text-label text-danger">
          {studio.sourceError}
        </p>
      ) : studio.unavailable ? (
        <p role="status" className="mb-2 text-label text-muted-foreground">
          This model is temporarily unavailable. Choose another model.
        </p>
      ) : showFunds ? (
        <div role="alert" className="mb-2 rounded-lg bg-danger/10 px-2.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-danger">{STUDIO_COPY.queue.fundsTitle}</p>
            <Link
              href="/pricing"
              className="shrink-0 rounded-full bg-surface-hover px-2 py-0.5 text-label font-medium text-foreground transition-colors hover:bg-surface-hover"
            >
              {STUDIO_COPY.queue.addCredits}
            </Link>
          </div>
          <p className="mt-1 text-label leading-relaxed text-muted-foreground">{STUDIO_COPY.queue.fundsBody}</p>
        </div>
      ) : atLimit ? (
        <p className="mb-2 text-label font-medium text-muted-foreground">{STUDIO_COPY.controls.renderLimit}</p>
      ) : showProgress ? (
        <p
          key={`missing-${studio.validation.version}`}
          className="field-shake mb-2 text-label font-medium text-danger"
          role="status"
        >
          {STUDIO_COPY.controls.requiredFields} {done}/{requirements.length}
        </p>
      ) : null}
      <Button
        type="button"
        size="cta"
        onClick={() => void studio.submit()}
        disabled={
          studio.catalogPending || studio.cost.total === null || studio.submission.status === "submitting" || atLimit
        }
        className="w-full"
      >
        {studio.submission.status === "submitting"
          ? STUDIO_COPY.controls.queuing
          : studio.task === "upscale"
            ? "Upscale image"
            : STUDIO_COPY.controls.generate[studio.mode]}
        <span aria-hidden>·</span>
        <span className="inline-flex shrink-0 justify-center">
          <StudioCost cost={studio.cost} />
        </span>
      </Button>
    </div>
  );
}
