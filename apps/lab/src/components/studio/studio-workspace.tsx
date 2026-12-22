"use client";

import { useStudio } from "./hooks/use-studio";
import { StudioControls } from "./studio-controls";
import { StudioPreview } from "./studio-preview";
import type { StudioWorkspaceProps } from "./types";

export function StudioWorkspace(props: StudioWorkspaceProps) {
  const studio = useStudio(props);
  return (
    <div className="flex min-h-[calc(100dvh-3rem-var(--consent-height,0px))] flex-col lg:h-[calc(100dvh-3rem-var(--consent-height,0px))] lg:min-h-144 lg:overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <StudioControls studio={studio} />
        <StudioPreview studio={studio} />
      </div>
    </div>
  );
}
