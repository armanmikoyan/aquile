"use client";

import { useState } from "react";
import { ImagesIcon as Images } from "@phosphor-icons/react/ssr";
import { STUDIO_COPY } from "../constants";
import type { StudioScopedProps } from "../types";
import type { InputRole } from "@/lib/catalog/types";
import { InputSlotRow } from "./input-slot-row";

export function StudioInputsField({ studio }: StudioScopedProps) {
  const [openRole, setOpenRole] = useState<InputRole | null>(null);

  if (!studio.taskFields.inputs || studio.taskSlots.length === 0) return null;

  return (
    <div className="relative mt-5">
      <p className="flex items-center gap-1.5 text-label font-medium text-muted-foreground">
        <Images weight="bold" className="size-3.5" />
        {STUDIO_COPY.controls.library}
      </p>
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
