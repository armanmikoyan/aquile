import { speechVoices } from "@aquile/contracts/workflows";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { Textarea } from "@/ui/textarea";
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
  if (task === "text_to_music" && selectedModel.slug === "minimax-music-2-6")
    return (
      <label htmlFor="studio-lyrics" className="block text-label">
        Lyrics (optional)
        <Textarea
          id="studio-lyrics"
          className="mt-2"
          maxLength={3500}
          value={studio.lyrics}
          onChange={(event) => studio.setLyrics(event.target.value)}
        />
      </label>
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
    <div className="space-y-2 text-label">
      {label}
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
    </div>
  );
}
