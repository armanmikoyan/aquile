"use client";

import { NAVIGATION_ROW, NAVIGATION_ICON } from "@/ui/navigation-row";
import { Link } from "@/components/link";
import { BellIcon as Bell, CheckIcon as Check } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { NOTIFICATION_TYPE_LABELS, NOTIFICATIONS_COPY } from "@/components/nav/constants";
import { useNotifications } from "@/components/nav/hooks";
import type { Notification } from "@/components/nav/types";
import { cn } from "cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";

type NavNotificationsProps = {
  notifications?: Notification[];
  sidebar?: boolean;
  onNavigate?: () => void;
};

export function NavNotifications({ notifications: initial = [], sidebar, onNavigate }: NavNotificationsProps) {
  const { notifications, unread, markRead } = useNotifications(initial);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size={sidebar ? "default" : "icon"}
          className={
            sidebar
              ? cn(NAVIGATION_ROW, "justify-start")
              : "relative size-11 lg:pointer-fine:size-8 rounded-lg text-muted-foreground hover:bg-surface-hover hover:text-foreground"
          }
          aria-label={NOTIFICATIONS_COPY.label}
        >
          <Bell
            weight={sidebar ? "regular" : "bold"}
            className={sidebar ? NAVIGATION_ICON : "size-5 lg:size-4.25"}
            strokeWidth={sidebar ? 1.8 : undefined}
          />
          {sidebar && NOTIFICATIONS_COPY.label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 p-1">
        <DropdownMenuLabel className="flex items-center justify-between">
          {NOTIFICATIONS_COPY.label}
          <span className="font-normal text-foreground">{unread.length} new</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {notifications.length === 0 ? (
          <p className="px-2.5 py-3 text-xs text-muted-foreground">{NOTIFICATIONS_COPY.empty}</p>
        ) : (
          notifications.map((item) => (
            <DropdownMenuItem key={item.id} asChild onSelect={() => void markRead(item.id)}>
              <Link href="/assets" onClick={onNavigate} className="items-start gap-2.5">
                <span
                  className={cn(
                    "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-surface-inset",
                    item.readAt ? "text-muted-foreground" : "text-foreground",
                  )}
                >
                  {item.readAt ? (
                    <Check weight="bold" className="size-3.5" />
                  ) : (
                    <Bell weight="bold" className="size-3.5" />
                  )}
                </span>
                <span>
                  <span className="block font-medium">{NOTIFICATION_TYPE_LABELS[item.type] ?? item.type}</span>
                  <span className="mt-0.5 block tabular-nums text-muted-foreground">{item.generationId}</span>
                </span>
              </Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
