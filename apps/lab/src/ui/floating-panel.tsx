"use client";
import * as React from "react";
import { DropdownMenu, Popover } from "radix-ui";
import { cn } from "cn";
import { useMobile } from "@/hooks/use-mobile";
import { SheetHandle } from "./sheet-handle";
import { OverlayLayerContext, useOverlayElement, useOverlayLayer } from "./overlay-layer";

type PanelKind = "popover" | "dropdown-menu";
type PanelState = {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const PanelStateContext = React.createContext<PanelState | null>(null);

export function FloatingRoot({
  kind,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof DropdownMenu.Root> & { kind: PanelKind }) {
  const Root = kind === "popover" ? Popover.Root : DropdownMenu.Root;
  const mobile = useMobile();
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : uncontrolledOpen;

  const setOpen = React.useCallback<React.Dispatch<React.SetStateAction<boolean>>>(
    (value) => {
      const next = typeof value === "function" ? value(open) : value;
      if (!controlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange, open],
  );
  const register = useOverlayLayer(open, (next) => setOpen(next));

  const state = React.useMemo(() => ({ open, setOpen }), [open, setOpen]);

  return (
    <OverlayLayerContext.Provider value={register}>
      <PanelStateContext.Provider value={state}>
        <Root data-slot={kind} {...props} modal={mobile || props.modal} open={open} onOpenChange={setOpen} />
      </PanelStateContext.Provider>
    </OverlayLayerContext.Provider>
  );
}

export function useFloatingPanel() {
  return React.useContext(PanelStateContext);
}

export type PanelOptions = { showClose?: boolean };

type PanelProps = PanelOptions &
  (
    | ({ kind: "popover" } & React.ComponentProps<typeof Popover.Content>)
    | ({ kind: "dropdown-menu" } & React.ComponentProps<typeof DropdownMenu.Content>)
  );

// Share positioning, animation and sheet gestures while Radix owns focus and keyboard semantics.
export function FloatingPanel({
  kind,
  children,
  showClose = true,
  className,
  sideOffset = 4,
  ref,
  ...props
}: PanelProps) {
  const panel = useFloatingPanel();
  const contentRef = useOverlayElement<HTMLDivElement>(ref);
  const menu = kind === "dropdown-menu";
  const { Portal, Content } = menu ? DropdownMenu : Popover;
  return (
    <Portal>
      <Content
        data-slot={`${kind}-content`}
        ref={contentRef}
        align={menu ? "start" : "center"}
        sideOffset={sideOffset}
        className={cn(
          "bg-surface-raised text-foreground shadow-floating z-50 rounded-lg duration-150 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          menu
            ? "max-h-(--radix-dropdown-menu-content-available-height) w-(--radix-dropdown-menu-trigger-width) min-w-32 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto p-1 text-xs data-[state=closed]:overflow-hidden"
            : "outline-hidden",
          className,
        )}
        {...props}
      >
        <SheetHandle showClose={showClose} onClick={() => panel?.setOpen(false)} />
        {children}
      </Content>
    </Portal>
  );
}
