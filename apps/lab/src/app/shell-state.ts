import { atom } from "jotai";
import type { MediaItem } from "@/components/media-card/types";
import type { SerializedMegaMenu } from "@/components/nav/types";
import type { SiteSidebarEntry } from "@/components/site/types";
import type { GenerationMode, ModelOption, StudioTake } from "@/components/studio/types";

/** Public studio data already loaded with the app chrome, so entering a studio never waits for it. */
export type AppShellStudio = {
  models: ModelOption[];
  takes: Record<GenerationMode, StudioTake[]>;
  presets: MediaItem[];
};

/** Chrome data resolved at request time, shared by the nav, sidebar, drawer and studios. */
export type AppShellChrome = {
  navMenus?: SerializedMegaMenu[];
  sidebar?: SiteSidebarEntry | null;
  studio: AppShellStudio;
};

const EMPTY_STUDIO: AppShellStudio = {
  models: [],
  takes: { video: [], image: [], audio: [] },
  presets: [],
};

export const EMPTY_APP_SHELL_CHROME: AppShellChrome = { studio: EMPTY_STUDIO };

export const shellChromeAtom = atom<Promise<AppShellChrome>>(Promise.resolve(EMPTY_APP_SHELL_CHROME));
