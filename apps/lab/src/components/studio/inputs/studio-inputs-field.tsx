"use client";

import { useState } from "react";
import { STUDIO_COPY } from "../constants";
import type { StudioScopedProps } from "../types";
import type { InputRole } from "@/lib/catalog/types";
import { InputSlotRow } from "./input-slot-row";

export function StudioInputsField({ studio }: StudioScopedProps) {
  const [openRole, setOpenRole] = useState<InputRole | null>(null);

  if (!studio.taskFields.inputs || studio.taskSlots.length === 0) return null;

  return (
    <div role="group" aria-label={STUDIO_COPY.controls.library}>
      {studio.taskSlots.map((slot) => (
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
