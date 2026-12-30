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
          className="max-h-[90dvh] overflow-y-auto p-0 sm:max-w-md"
        >
          <DialogTitle className="sr-only">Sign in</DialogTitle>
          <LoginForm next={next || undefined} />
        </DialogContent>
      </Dialog>
    </LoginContext.Provider>
  );
}
