"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Dialog, DialogContent } from "@/ui/dialog";
import { MediaBackdrop } from "./media-backdrop";
import { MediaInfo } from "./media-info";
import { MediaStage } from "./media-stage";
import type { MediaSelection, MediaViewerContextValue, MediaViewerProps, OpenMediaOptions } from "./types";

const MediaViewerContext = createContext<MediaViewerContextValue>({ openMedia: () => {} });

export function useMediaViewer(): MediaViewerContextValue {
  return useContext(MediaViewerContext);
}

function MediaViewer({ item, favorite, onClose }: MediaViewerProps) {
  const [liked, setLiked] = useState(favorite);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        data-fullscreen
        showCloseButton={false}
        className="inset-0 top-0 left-0 flex h-svh max-h-svh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none bg-background p-0 ring-0 sm:max-w-none"
      >
        <MediaBackdrop item={item} />

        <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-2 p-2 sm:gap-3 sm:p-3 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-1 lg:p-4">
          <div className="relative isolate min-h-0 flex-1 overflow-hidden rounded-2xl bg-foreground/2 shadow-[0_2rem_6rem_-3rem_rgba(0,0,0,0.9)]">
            <MediaStage item={item} />
          </div>

          <aside className="relative isolate flex h-[42svh] min-h-0 shrink-0 flex-col overflow-hidden rounded-2xl bg-surface shadow-[0_2rem_6rem_-3rem_rgba(0,0,0,0.9)] lg:h-auto">
            <MediaInfo item={item} favorite={liked} onFavoriteChange={setLiked} onClose={onClose} />
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function MediaViewerProvider({ children }: { children: React.ReactNode }) {
  const [selection, setSelection] = useState<MediaSelection | null>(null);
  const openMedia = useCallback((item: MediaSelection["item"], options?: OpenMediaOptions) => {
    setSelection({ item, favorite: options?.favorite ?? false });
  }, []);
  const value = useMemo(() => ({ openMedia }), [openMedia]);

  return (
    <MediaViewerContext.Provider value={value}>
      {children}
      {selection ? (
        <MediaViewer
          key={selection.item.id}
          item={selection.item}
          favorite={selection.favorite}
          onClose={() => setSelection(null)}
        />
      ) : null}
    </MediaViewerContext.Provider>
  );
}
