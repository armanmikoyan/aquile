import { StudioField } from "./studio-field";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { StudioInputsField } from "./inputs/studio-inputs-field";
import { StudioModelField } from "./studio-model-field";
import type { StudioScopedProps } from "./types";

export function UpscaleControls({ studio }: StudioScopedProps) {
  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 sm:px-4 lg:pt-4">
      <StudioModelField studio={studio} />
      <StudioInputsField studio={studio} />
      <StudioField label="Upscale factor">
        <SegmentedTabs<string>
          fullWidth
          ariaLabel="Upscale factor"
          value={studio.resolution}
          onValueChange={studio.setResolution}
          options={studio.resolutionOptions.map((value) => ({ value, label: value.replace("x", "×") }))}
        />
      </StudioField>
      <StudioField label="Output format">
        <SegmentedTabs<"PNG" | "JPG" | "WEBP">
          fullWidth
          ariaLabel="Output format"
          value={studio.outputFormat}
          onValueChange={studio.setOutputFormat}
          options={[
            { value: "PNG", label: "PNG" },
            { value: "JPG", label: "JPEG" },
            { value: "WEBP", label: "WebP" },
          ]}
        />
      </StudioField>
    </div>
  );
}
