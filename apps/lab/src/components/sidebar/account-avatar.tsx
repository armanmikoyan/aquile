"use client";

import { Skeleton } from "@/ui/skeleton";
import { SignInIcon as LogIn, UserCircleIcon as UserRound } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { BalanceRing } from "./balance-ring";
import { AVATAR_PLACEHOLDER_CLASS } from "./constants";
import type { AccountAvatarProps } from "./types";

export function AccountAvatar({ avatarUrl, variant = "user", balance }: AccountAvatarProps) {
  if (variant === "loading") {
    return <Skeleton className={AVATAR_PLACEHOLDER_CLASS} />;
  }

  if (variant === "login") {
    return (
      <span className={cn(AVATAR_PLACEHOLDER_CLASS, "grid place-items-center text-foreground")}>
        <LogIn className="size-3.5" strokeWidth={1.8} />
      </span>
    );
  }

  return (
    <span
      data-account-avatar={balance !== undefined ? "" : undefined}
      data-balance={balance}
      data-avatar-url={balance !== undefined ? (avatarUrl ?? "") : undefined}
      className="relative flex size-7 shrink-0 items-center justify-center"
    >
      <span
        className={cn(
          "size-full overflow-hidden rounded-full",
          !avatarUrl && "grid place-items-center bg-surface-hover text-foreground/70",
        )}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote provider avatar, no loader needed
          <img
            src={avatarUrl}
            alt=""
            width={28}
            height={28}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="size-full object-cover"
          />
        ) : (
          <UserRound className="size-3.5" strokeWidth={2} data-avatar-placeholder />
        )}
      </span>
      {balance !== undefined ? <BalanceRing balance={balance} /> : null}
    </span>
  );
}
