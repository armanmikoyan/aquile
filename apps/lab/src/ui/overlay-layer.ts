"use client";

import * as React from "react";

type OverlayLayer = {
  elements: Set<Element>;
  close: () => void;
};

type OverlayRegister = (element: Element) => () => void;

export const OverlayLayerContext = React.createContext<OverlayRegister | null>(null);
const layers: OverlayLayer[] = [];
let pointerListening = false;
let clickListening = false;
let suppressClick = false;

function updateListeners() {
  const listenPointerDown = layers.length > 0;
  if (listenPointerDown !== pointerListening) {
    pointerListening = listenPointerDown;
    if (listenPointerDown) document.addEventListener("pointerdown", handlePointerDown, true);
    else document.removeEventListener("pointerdown", handlePointerDown, true);
  }

  const listenClick = listenPointerDown || suppressClick;
  if (listenClick !== clickListening) {
    clickListening = listenClick;
    if (listenClick) {
      document.addEventListener("click", handleClick, true);
      window.addEventListener("pointercancel", handlePointerCancel, true);
    } else {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("pointercancel", handlePointerCancel, true);
    }
  }
}

function handlePointerDown(event: PointerEvent) {
  suppressClick = false;
  const layer = layers.at(-1);
  const target = event.target;
  if (!layer || !(target instanceof Node)) return;

  for (const element of layer.elements) {
    if (element.contains(target)) return;
  }

  // Dismiss only: the interaction that closes the layer must not activate
  // whatever sits underneath it.
  suppressClick = true;
  updateListeners();
  event.preventDefault();
  event.stopPropagation();
  layer.close();
}

function handleClick(event: MouseEvent) {
  if (!suppressClick) return;
  suppressClick = false;
  updateListeners();
  event.preventDefault();
  event.stopPropagation();
}

function handlePointerCancel() {
  suppressClick = false;
  updateListeners();
}

export function useOverlayLayer(open: boolean, onOpenChange?: (open: boolean) => void) {
  const onOpenChangeRef = React.useRef(onOpenChange);
  React.useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  });

  const [layer] = React.useState<OverlayLayer>(() => ({
    elements: new Set<Element>(),
    close: () => onOpenChangeRef.current?.(false),
  }));

  React.useEffect(() => {
    if (!open) return;
    layers.push(layer);
    updateListeners();
    return () => {
      const index = layers.indexOf(layer);
      if (index !== -1) layers.splice(index, 1);
      updateListeners();
    };
  }, [layer, open]);

  return React.useCallback<OverlayRegister>(
    (element) => {
      layer.elements.add(element);
      return () => {
        layer.elements.delete(element);
      };
    },
    [layer],
  );
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
}

export function useOverlayElement<T extends Element>(forwardedRef?: React.Ref<T>): React.RefCallback<T> {
  const register = React.useContext(OverlayLayerContext);
  return React.useCallback(
    (node: T | null) => {
      if (!node) {
        assignRef(forwardedRef, null);
        return;
      }

      const unregister = register?.(node);
      assignRef(forwardedRef, node);
      return () => {
        unregister?.();
        assignRef(forwardedRef, null);
      };
    },
    [forwardedRef, register],
  );
}
