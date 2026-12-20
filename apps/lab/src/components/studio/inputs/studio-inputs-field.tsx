"use client";

import { useEffect, useState } from "react";
import { ImagesIcon as Images } from "@phosphor-icons/react/ssr";
import { STUDIO_COPY } from "../constants";
import type { StudioScopedProps } from "../types";
import type { InputRole } from "@/lib/catalog/types";
import { InputSlotRow } from "./input-slot-row";

export function StudioInputsField({ studio }: StudioScopedProps) {
  const [openRole, setOpenRole] = useState<InputRole | null>(null);

  useEffect(() => {
    if (!openRole) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;

      if (!target || target.closest("[data-studio-picker]") || target.closest("[data-studio-input-add]")) return;

      setOpenRole(null);
    };

    document.addEventListener("pointerdown", onPointerDown);

    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [openRole]);

  if (!studio.taskFields.inputs || studio.taskSlots.length === 0) return null;

  return (
    <div className="relative mt-5">
      <p className="flex items-center gap-1.5 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        <Images weight="bold" className="size-3.5" />
        {STUDIO_COPY.controls.library}
      </p>
      {studio.taskSlots.map((slot) => (
        <InputSlotRow
          key={slot.role}
          studio={studio}
          slot={slot}
          open={openRole === slot.role}
          onOpen={() => setOpenRole((current) => (current === slot.role ? null : slot.role))}
          onClose={() => setOpenRole(null)}
        />
      ))}
    </div>
  );
}
