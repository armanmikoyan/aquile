import { notFound } from "next/navigation";
import { StudioRoute } from "@/components/studio/studio-route";
import { GENERATION_MODES } from "@/components/studio/constants";
import { studioHistory } from "@/components/studio/query";

export const instant = true;

export function generateStaticParams() {
  return GENERATION_MODES.map((mode) => ({ mode }));
}

export default async function Page({ params }: PageProps<"/create/[mode]">) {
  const { mode: segment } = await params;
  const mode = GENERATION_MODES.find((value) => value === segment);

  if (!mode) notFound();

  return <StudioRoute mode={mode} {...await studioHistory(mode)} />;
}
