"use client";

import { useState } from "react";
import { StudioFieldBadge } from "../studio-field-badge";
import { STUDIO_COPY } from "../constants";
import type { StudioScopedProps } from "../types";
import type { InputRole, InputSlot } from "@/lib/catalog/types";
import { InputSlotRow } from "./input-slot-row";

export function StudioInputsField({ studio }: StudioScopedProps) {
  const [openRole, setOpenRole] = useState<InputRole | null>(null);

  if (!studio.taskFields.inputs || studio.taskSlots.length === 0) return null;

  const video = studio.task === "text_to_video";
  const frames = video ? studio.slotsForModel.filter((slot) => slot.role !== "reference_image") : [];
  const regular = studio.slotsForModel.filter((slot) => !video || slot.role === "reference_image");
  const framesDisabledReason =
    frames.length && !studio.taskSlots.some((slot) => slot.role === "first_frame")
      ? "Remove reference images to use frames."
      : undefined;
  const required = frames.find((slot) => slot.min > 0 && !studio.inputs.some((input) => input.role === slot.role));
  function renderSlot(slot: InputSlot) {
    const compact = frames.includes(slot);
    const disabledReason = studio.taskSlots.includes(slot)
      ? undefined
      : compact
        ? framesDisabledReason
        : "Remove frames to use reference images.";
    return (
      <InputSlotRow
        key={slot.role}
        studio={studio}
        slot={slot}
        compact={compact}
        disabledReason={disabledReason}
        open={openRole === slot.role}
        onOpen={() => setOpenRole(slot.role)}
        onClose={() => setOpenRole(null)}
      />
    );
  }
  return (
    <div role="group" aria-label={STUDIO_COPY.controls.library}>
      {regular.length > 0 && <div>{regular.map(renderSlot)}</div>}
      {frames.length > 0 && (
        <div className="mt-4 first:mt-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="field-label">
              {required ? (required.role === "first_frame" ? "Add a first frame" : "Add a last frame") : "Video frames"}
            </p>
            <StudioFieldBadge
              required={!!required}
              missing={!!required && studio.validation.inputs.includes(required.role)}
            />
          </div>
          {framesDisabledReason && <p className="mb-2 supporting-label">{framesDisabledReason}</p>}
          <div className="flex flex-wrap gap-3">{frames.map(renderSlot)}</div>
        </div>
      )}
    </div>
  );
}
