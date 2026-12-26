import { modelLogoSource } from "./logo-source";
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
  const src = modelLogoSource(vendor?.name, vendor?.logoUrl);
  return src ? (
    <ModelImage src={src} size={18} className={cn(MODEL_LOGO_CLASSES, className)} fallback={fallback} />
  ) : (
    fallback
  );
}
