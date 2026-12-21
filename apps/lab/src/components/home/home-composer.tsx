"use client";

import { useAtomValue } from "jotai";
import { shellChromeAtom } from "@/components/shell/state";
import { PromptComposer } from "@/components/studio/prompt-composer";

export function HomeComposer() {
  const { models } = useAtomValue(shellChromeAtom).studio;
  return <PromptComposer className="mx-auto max-w-190 text-left" models={models} />;
}
