"use client";

import { useEffect, useRef, useState } from "react";
import { GiftIcon } from "@phosphor-icons/react/ssr";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";

// Development preview only. Paddle settlement currently rejects discounted transactions.
export function GiftOffer() {
  const [open, setOpen] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelClose = () => clearTimeout(timer.current);
  useEffect(() => cancelClose, []);

  const hover = {
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      cancelClose();
      setOpen(true);
    },
    onPointerLeave: (event: React.PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      cancelClose();
      timer.current = setTimeout(() => setOpen(false), 250);
    },
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        {...hover}
        aria-label="5% discount offer"
        className="grid size-8 shrink-0 place-items-center rounded-lg text-brand hover:bg-brand/10 focus-visible:ring-2 focus-visible:ring-brand"
      >
        <GiftIcon size={20} weight="duotone" />
      </PopoverTrigger>
      <PopoverContent
        {...hover}
        align="end"
        sideOffset={10}
        aria-label="Top-up offer"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onFocusCapture={cancelClose}
        className="w-64 p-4"
      >
        <p className="card-title">5% off your next top-up</p>
        <p className="mt-1 text-sm text-muted-foreground">Save $1 on a $20 top-up before fees and tax.</p>
        <button
          type="button"
          disabled={claimed}
          onClick={() => setClaimed(true)}
          className="mt-3 w-full rounded-lg bg-brand py-2 text-sm font-semibold text-background disabled:bg-brand/15 disabled:text-brand"
        >
          {claimed ? "Preview only · No discount applied" : "Claim 5% off"}
        </button>
      </PopoverContent>
    </Popover>
  );
}
