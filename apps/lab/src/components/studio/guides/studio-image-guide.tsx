import { memo } from "react";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react/ssr";
import { IMAGE_GUIDE, IMAGE_TASK_GUIDES } from "./guide-constants";
import { useImageGuide } from "./use-image-guide";
import type { StudioImageGuideProps } from "../types";
import { PromptDemo } from "./guide-prompt";
import { SettingsDemo } from "./guide-settings";
import { DropDemo, ReferencesDemo, MentionDemo } from "./guide-references";
import { EditDemo, ResultDemo } from "./guide-result";

export const StudioImageGuide = memo(function StudioImageGuide({ title, task, settings }: StudioImageGuideProps) {
  const guide = IMAGE_TASK_GUIDES[task];
  const { stage, paused, reduced, toggle, frame } = useImageGuide(guide.duration);
  const Playback = paused ? PlayIcon : PauseIcon;
  return (
    <section
      ref={stage}
      className="@container mx-auto lg:min-h-full lg:flex lg:flex-col lg:justify-center rounded-lg bg-surface px-3 py-4 sm:py-6 sm:px-6"
    >
      <div className="relative mb-3 sm:mb-6 text-center">
        <h2 className="px-10 text-base">{title}</h2>
        <p className="mx-auto mt-1 max-w-md text-2xs leading-relaxed text-muted-foreground">{guide.body}</p>
        {!reduced && (
          <button
            type="button"
            onClick={toggle}
            aria-label={paused ? IMAGE_GUIDE.play : IMAGE_GUIDE.pause}
            className="absolute -top-1 right-0 grid size-11 md:size-9 place-items-center rounded-full text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground"
          >
            <Playback weight="fill" className="size-4" />
          </button>
        )}
      </div>
      <ol className="mx-auto grid w-full max-w-3xl gap-3 @2xl:grid-cols-3">
        {guide.steps.map(({ art, title: heading, detail }, index) => {
          const Demo = {
            references: ReferencesDemo,
            mentions: MentionDemo,
            drop: DropDemo,
            edit: EditDemo,
            prompt: PromptDemo,
            frame: SettingsDemo,
            result: ResultDemo,
          }[art];
          return (
            <li key={art} className="mx-auto min-w-0 w-full max-w-sm">
              <div className="relative isolate grid w-full aspect-4/3 place-items-center overflow-hidden rounded-xl bg-background">
                <Demo settings={settings} guide={guide} frame={frame} />
              </div>
              <h3 className="mt-2 flex items-center gap-2 text-label font-medium">
                <span className="tabular-nums text-brand">0{index + 1}</span>
                {heading}
              </h3>
              <p className="mt-1 text-2xs leading-relaxed text-muted-foreground">{detail}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
});
