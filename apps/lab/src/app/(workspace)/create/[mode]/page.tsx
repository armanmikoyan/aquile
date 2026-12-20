import { notFound } from "next/navigation";
import { StudioRoute } from "@/components/studio/studio-route";
import { GENERATION_MODES } from "@/components/studio/constants";
import { historyPath } from "@/components/studio/query";
import type { EngineGenerationPage } from "@/lib/generations/types";
import { getBalance } from "@/lib/billing/balance";
import { engineUser } from "@/lib/engine/data";

export const instant = true;

export function generateStaticParams() {
  return GENERATION_MODES.map((mode) => ({ mode }));
}

export default async function Page({ params }: PageProps<"/create/[mode]">) {
  const { mode: segment } = await params;
  const mode = GENERATION_MODES.find((value) => value === segment);

  if (!mode) notFound();

  const [history, billing] = await Promise.all([engineUser<EngineGenerationPage>(historyPath(mode)), getBalance()]);

  return (
    <StudioRoute
      mode={mode}
      history={history?.generations ?? []}
      cursor={history?.nextCursor ?? null}
      balance={billing.available}
    />
  );
}
