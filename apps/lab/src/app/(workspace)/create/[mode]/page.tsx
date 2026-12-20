import { Suspense } from "react";
import { notFound } from "next/navigation";
import { StudioRoute } from "@/components/studio/studio-route";
import { StudioSkeleton } from "@/components/studio/studio-skeleton";
import { GENERATION_MODES } from "@/components/studio/constants";
import { historyPath } from "@/components/studio/query";
import type { EngineGenerationPage } from "@/components/studio/types";
import type { EngineBalance } from "@/components/billing/types";
import { microsToUSD } from "@/components/studio/utils";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineGet, engineUser } from "@/lib/engine/data";

export const instant = true;
export function generateStaticParams() {
  return GENERATION_MODES.map((mode) => ({ mode }));
}

async function Content({ params }: PageProps<"/create/[mode]">) {
  const { mode: segment } = await params;
  const mode = GENERATION_MODES.find((value) => value === segment);
  if (!mode) notFound();
  const [history, billing] = await Promise.all([
    engineUser<EngineGenerationPage>(historyPath(mode)),
    engineGet<{ balance: EngineBalance }>(ENGINE_PATHS.balance),
  ]);
  return (
    <StudioRoute
      mode={mode}
      history={history?.generations ?? []}
      cursor={history?.nextCursor ?? null}
      balance={microsToUSD(billing?.balance.availableMicros ?? 0)}
    />
  );
}
export default function Page(props: PageProps<"/create/[mode]">) {
  return (
    <Suspense fallback={<StudioSkeleton />}>
      <Content {...props} />
    </Suspense>
  );
}
