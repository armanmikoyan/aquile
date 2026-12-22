"use client";

import { useStudioShell } from "@/components/shell/state";
import { PromptComposer } from "@/components/studio/prompt-composer";
import type { HomeProps } from "./types";

export function HomeComposer({ initialModels }: Pick<HomeProps, "initialModels">) {
  const { studio } = useStudioShell();
  // Once the banner fits alongside the composer, reserve only the space it needs.
  return (
    <PromptComposer
      className="mx-auto max-w-190 text-left @min-[60rem]/hero:w-auto @min-[60rem]/hero:mr-[max(50%-23.75rem,var(--consent-width,0px))]"
      models={studio?.models ?? initialModels}
    />
  );
}
