"use client";

import type * as React from "react";

import { Popover as PopoverPrimitive } from "radix-ui";
import { FloatingRoot, FloatingPanel, type PanelOptions } from "./floating-panel";

function Popover(props: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <FloatingRoot kind="popover" {...props} />;
}

function PopoverTrigger({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverAnchor({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

function PopoverContent(props: React.ComponentProps<typeof PopoverPrimitive.Content> & PanelOptions) {
  return <FloatingPanel kind="popover" {...props} />;
}

export { Popover, PopoverTrigger, PopoverAnchor, PopoverContent };
