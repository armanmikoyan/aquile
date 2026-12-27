"use client";

import { useState } from "react";
import { STUDIO_COPY } from "../constants";
import type { StudioScopedProps } from "../types";
import type { InputRole } from "@/lib/catalog/types";
import { referenceEntries } from "../utils";
import { AssetThumb, InputSlotRow } from "./input-slot-row";

export function StudioInputsField({ studio }: StudioScopedProps) {
  const [openRole, setOpenRole] = useState<InputRole | null>(null);

  if (!studio.taskFields.inputs || studio.taskSlots.length === 0) return null;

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
      {studio.taskSlots
        .filter((slot) => !studio.sceneId || slot.role === "reference_image")
        .map((slot) => (
          <InputSlotRow
            key={slot.role}
            studio={studio}
            slot={slot}
            open={openRole === slot.role}
            onOpen={() => setOpenRole(slot.role)}
            onClose={() => setOpenRole(null)}
          />
        ))}
    </div>
  );
}
