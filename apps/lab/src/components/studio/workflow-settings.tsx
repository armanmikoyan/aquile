import { StudioField } from "./studio-field";
import { speechVoices } from "@aquile/contracts/workflows";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { StudioSelectField } from "./studio-select-field";
import type { StudioScopedProps } from "./types";

export function WorkflowSettings({ studio }: StudioScopedProps) {
  const { task, selectedModel } = studio;
  if (task === "motion_control")
    return (
      <>
        <StudioSelectField
          label="Match orientation to"
          value={studio.orientation}
          options={[
            { value: "video", label: "Motion video" },
            { value: "image", label: "Character image" },
          ]}
          onChange={(value) => studio.setOrientation(value === "image" ? "image" : "video")}
        />
        <SoundControl
          label="Keep original sound"
          enabled={studio.keepOriginalSound}
          onChange={studio.setKeepOriginalSound}
        />
      </>
    );
  if (task === "text_to_speech" && selectedModel.slug === "minimax-speech-2-8")
    return (
      <StudioSelectField label="Voice" value={studio.voice} options={[...speechVoices]} onChange={studio.setVoice} />
    );
  if (studio.taskFields.audio && selectedModel.capabilities.audio)
    return <SoundControl label="Generate audio" enabled={studio.audio} onChange={studio.setAudio} />;
  return null;
}
function SoundControl({
  label,
  enabled,
  onChange,
}: {
  label: string;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  return (
    <StudioField label={label}>
      <SegmentedTabs<"on" | "off">
        fullWidth
        ariaLabel={label}
        value={enabled ? "on" : "off"}
        onValueChange={(value) => onChange(value === "on")}
        options={[
          { label: "On", value: "on" },
          { label: "Off", value: "off" },
        ]}
      />
    </StudioField>
  );
}
