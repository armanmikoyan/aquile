import { ModelImage } from "./model-image";
import { MagicWandIcon as WandSparkles } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { MODEL_LOGO_CLASSES, MODEL_LOGO_FALLBACK_CLASSES, MODEL_LOGO_GLYPH_CLASSES } from "./constants";
import type { ModelLogoProps } from "./types";

export function ModelLogo({ vendor, className }: ModelLogoProps) {
  const fallback = (
    <span aria-hidden className={cn(MODEL_LOGO_FALLBACK_CLASSES, className)}>
      {vendor ? vendor.name.charAt(0) : <WandSparkles weight="bold" className={MODEL_LOGO_GLYPH_CLASSES} />}
    </span>
  );
  return vendor?.logoUrl ? (
    <ModelImage
      vendor={vendor.name}
      src={vendor.logoUrl}
      size={22}
      className={cn(MODEL_LOGO_CLASSES, className)}
      fallback={fallback}
    />
  ) : (
    fallback
  );
}
