"use client";

import { Skeleton } from "@/ui/skeleton";
import { useState } from "react";
import { Link } from "@/components/link";
import { CaretDownIcon as ChevronDown } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { useLoginHref, useSessionUser, useSignOut } from "@/components/auth/hooks";
import { AccountAvatar } from "./account-avatar";
import { AccountRowLabel } from "./account-row-label";
import { ACCOUNT_MENU_COPY, SIDEBAR_COPY } from "./constants";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { SidebarInlinePane } from "./sidebar-inline-pane";
import type { SidebarInlineAccountProps } from "./types";

export function SidebarInlineAccount({ onNavigate, balance, accountLinks }: SidebarInlineAccountProps) {
  const [open, setOpen] = useState(false);

  const { user, loading } = useSessionUser();
  const { signOut, pending } = useSignOut();
  const loginHref = useLoginHref();
  if (loading) {
    return (
      <div aria-hidden className="flex h-11 w-full items-center gap-2.5 rounded-lg px-2">
        <AccountAvatar variant="loading" />
        <Skeleton className="h-2 w-20 rounded-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href={loginHref}
        onClick={onNavigate}
        aria-label={ACCOUNT_MENU_COPY.login}
        className="flex h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left text-muted-foreground outline-none transition-colors hover:bg-surface-hover hover:text-foreground"
      >
        <AccountAvatar variant="login" />
        <AccountRowLabel>{ACCOUNT_MENU_COPY.login}</AccountRowLabel>
      </Link>
    );
  }

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverContent aria-label={SIDEBAR_COPY.accountMenu} side="top" className="z-100 w-72 p-1.5">
        <SidebarInlinePane
          pending={pending}
          balance={balance}
          accountLinks={accountLinks}
          onNavigate={onNavigate}
          onSignOut={() => {
            setOpen(false);
            onNavigate?.();
            void signOut();
          }}
        />
      </PopoverContent>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={SIDEBAR_COPY.accountMenu}
          aria-expanded={open}
          className="flex h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left text-muted-foreground outline-none transition-colors hover:text-foreground"
        >
          <AccountAvatar avatarUrl={user.avatarUrl} balance={balance} />
          <AccountRowLabel>{user.email ?? ACCOUNT_MENU_COPY.account}</AccountRowLabel>
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none",
              open && "rotate-180",
            )}
          />
        </button>
      </PopoverTrigger>
    </Popover>
  );
}
