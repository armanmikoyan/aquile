import { StudioRoute } from "@/components/studio/studio-route";

export const instant = true;

export function generateStaticParams() {
  return [{ mode: "video" }, { mode: "image" }, { mode: "audio" }];
}

export default function Page() {
  return <StudioRoute />;
}
