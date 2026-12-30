"use client";

import { useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { LoginContext } from "@/components/link";
import { Dialog, DialogContent, DialogTitle } from "@/ui/dialog";

const LoginForm = dynamic(() => import("./index").then((module) => module.LoginForm), {
  loading: () => (
    <div className="grid h-64 place-items-center" role="status">
      Loading sign-in…
    </div>
  ),
});

export function LoginProvider({ children }: { children: ReactNode }) {
  const [next, setNext] = useState<string | null>(null);
  return (
    <LoginContext.Provider value={setNext}>
      {children}
      <Dialog
        open={next !== null}
        onOpenChange={(open) => {
          if (!open) setNext(null);
        }}
      >
        <DialogContent
          data-fullscreen
          aria-describedby={undefined}
          className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md gap-0 overflow-y-auto bg-surface p-0 sm:max-w-md md:max-w-[min(56rem,calc(100%-2rem))] md:grid-cols-[2fr_3fr]"
        >
          <DialogTitle className="sr-only">Sign in</DialogTitle>
          <div
            aria-hidden
            className="hidden bg-cover bg-center md:block md:bg-[url('https://pub-917af540fbdf414eab3de426ce99221e.r2.dev/site/images/collection/ashen-court.webp')]"
          />
          <div className="grid min-w-0 items-center md:min-h-[min(38rem,90dvh)]">
            <LoginForm showLogo next={next || undefined} />
          </div>
        </DialogContent>
      </Dialog>
    </LoginContext.Provider>
  );
}
