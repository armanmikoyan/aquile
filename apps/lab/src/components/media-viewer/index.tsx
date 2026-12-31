"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { SheetHandle } from "@/ui/sheet-handle";
import { Dialog, DialogContent } from "@/ui/dialog";
import { MediaBackdrop } from "./media-backdrop";
import { MediaInfo } from "./media-info";
import { MediaStage } from "./media-stage";
import type { MediaSelection, MediaViewerContextValue, MediaViewerProps, OpenMediaOptions } from "./types";

const MediaViewerContext = createContext<MediaViewerContextValue>({ openMedia: () => {}, isOpen: false });

export function useMediaViewer(): MediaViewerContextValue {
  return useContext(MediaViewerContext);
}

function MediaViewer({ item, favorite, onClose }: MediaViewerProps) {
  const [liked, setLiked] = useState(favorite);
  const [expanded, setExpanded] = useState(false);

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
        className="inset-0 top-0 left-0 flex h-dvh max-h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none bg-background p-0 ring-0 sm:max-w-none"
      >
        <MediaBackdrop item={item} />

        <div
          data-sheet-root
          className="relative z-10 flex min-h-0 flex-1 flex-col lg:gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-1 lg:p-4"
        >
          <div className="relative isolate min-h-0 flex-1 overflow-hidden lg:rounded-2xl lg:shadow-overlay">
            <MediaStage item={item} />
          </div>

          <aside
            data-expanded={expanded}
            className="group/details relative isolate flex shrink-0 max-lg:h-[calc(8.25rem_+_env(safe-area-inset-bottom))] max-lg:min-h-[calc(8.25rem_+_env(safe-area-inset-bottom))] lg:min-h-0 flex-col overflow-hidden rounded-t-3xl bg-surface-raised lg:bg-surface pb-[env(safe-area-inset-bottom)] shadow-overlay transition-[height] duration-200 ease-out data-[dragging]:transition-none max-lg:data-[expanded=true]:h-[72dvh] max-lg:max-h-[72dvh] motion-reduce:transition-none lg:rounded-2xl lg:pb-0"
          >
            <SheetHandle
              aria-label={expanded ? "Collapse asset details" : "Expand asset details"}
              expanded={expanded}
              onExpandedChange={setExpanded}
            />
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
  const isOpen = selection !== null;
  const value = useMemo(() => ({ openMedia, isOpen }), [openMedia, isOpen]);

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
