"use client";

import { useState } from "react";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { StudioFieldBadge } from "../studio-field-badge";
import { STUDIO_COPY } from "../constants";
import type { StudioScopedProps } from "../types";
import type { InputRole } from "@/lib/catalog/types";
import { referenceEntries } from "../utils";
import { AssetThumb, InputSlotRow } from "./input-slot-row";

export function StudioInputsField({ studio }: StudioScopedProps) {
  const [openRole, setOpenRole] = useState<InputRole | null>(null);

  if (!studio.taskFields.inputs || studio.taskSlots.length === 0) return null;

  const frames = studio.task === "text_to_video" && studio.taskSlots.some((slot) => slot.role === "first_frame");
  const required = studio.taskSlots.find(
    (slot) => slot.min > 0 && !studio.inputs.some((input) => input.role === slot.role),
  );
  const scene =
    studio.sceneId &&
    referenceEntries(studio.inputs, [...studio.assets, ...studio.favorites], studio.presets).find(
      (ref) => ref.asset.id === studio.sceneId,
    );
  return (
    <div role="group" aria-label={STUDIO_COPY.controls.library}>
      {scene && (
        <div className="flex items-center gap-3">
          <AssetThumb asset={scene.asset} />
          <div>
            <p className="text-label font-medium text-foreground">Original scene</p>
            <p className="text-2xs text-muted-foreground">{scene.label}</p>
          </div>
        </div>
      )}
      {studio.videoInputMode && (
        <SegmentedTabs
          ariaLabel="Video image inputs"
          fullWidth
          className="mb-3"
          value={studio.videoInputMode}
          options={[
            { value: "references", label: "References" },
            { value: "frames", label: "Frames" },
          ]}
          onValueChange={(mode) => {
            setOpenRole(null);
            studio.setVideoInputMode(mode);
          }}
        />
      )}
      {frames && (
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-label font-medium text-foreground">
            {required ? (required.role === "first_frame" ? "Add a first frame" : "Add a last frame") : "Video frames"}
          </p>
          <StudioFieldBadge
            required={!!required}
            missing={!!required && studio.validation.inputs.includes(required.role)}
          />
        </div>
      )}
      <div className={frames ? "flex flex-wrap gap-3" : undefined}>
        {studio.taskSlots
          .filter((slot) => !studio.sceneId || slot.role === "reference_image")
          .map((slot) => (
            <InputSlotRow
              key={slot.role}
              studio={studio}
              slot={slot}
              compact={frames}
              open={openRole === slot.role}
              onOpen={() => setOpenRole(slot.role)}
              onClose={() => setOpenRole(null)}
            />
          ))}
      </div>
    </div>
  );
}
