import { GENERATION_MODES, STUDIO_TASKS, WORKFLOW_PARENT } from "@/components/studio/constants";
import { studioPath } from "@/components/studio/studio-path";
export { default } from "../page";
export const instant = false;
export function generateStaticParams() {
  return GENERATION_MODES.flatMap((mode) =>
    STUDIO_TASKS[mode]
      .filter(({ task }) => !WORKFLOW_PARENT[task])
      .map(({ task }) => ({ mode, feature: studioPath(mode, task).split("/")[3] })),
  );
}
