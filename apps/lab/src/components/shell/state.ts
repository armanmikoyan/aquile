"use client";

import { useSyncExternalStore } from "react";
import { atom, useAtomValue } from "jotai";
import { unwrap } from "jotai/utils";
import type { MediaItem } from "@/lib/media/types";
import type { SerializedMegaMenu } from "@/components/nav/types";
import type { SiteSidebarEntry } from "@/lib/site/types";
import type { GenerationMode, ModelOption, StudioTake } from "@/lib/catalog/types";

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

const subscribe = () => () => {};
const chromeAtom = unwrap(shellChromeAtom);

/** Keep the static model snapshot through hydration, even if the live data arrived first. */
export function useStudioShell() {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const chrome = useAtomValue(chromeAtom);
  return { hydrated, studio: hydrated ? chrome?.studio : undefined };
}
