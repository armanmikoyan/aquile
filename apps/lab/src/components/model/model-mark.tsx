import { modelLogoSource } from "./logo-source";
import { cn } from "cn";
import { MODEL_MARK_SIZES } from "./constants";
import { ModelLogo } from "./model-logo";
import type { ModelMarkProps } from "./types";

export function ModelMark({ vendor, size = "md", plain = false, className }: ModelMarkProps) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center",
        !plain && !modelLogoSource(vendor?.name, vendor?.logoUrl) && "bg-surface-raised",
        MODEL_MARK_SIZES[size],
        className,
      )}
    >
      <ModelLogo vendor={vendor} />
    </span>
  );
}
