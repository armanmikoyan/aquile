"use client";

import { BellIcon as Bell } from "@phosphor-icons/react/ssr";
import { PaneHeader } from "@/components/pane-header";
import { NOTIFICATION_TYPE_LABELS } from "@/components/nav/constants";
import { useNotifications } from "@/components/nav/hooks";
import type { Notification } from "@/components/nav/types";
import { cn } from "cn";
import { SETTINGS_COPY } from "./constants";

export function SettingsNotificationsPane({ notifications: initial = [] }: { notifications?: Notification[] }) {
  const { notifications, markRead } = useNotifications(initial);
  const formatter = new Intl.DateTimeFormat(SETTINGS_COPY.account.dateLocale, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div>
      <PaneHeader title={SETTINGS_COPY.notifications.title} description={SETTINGS_COPY.notifications.description} />
      <div className="p-3 sm:p-5">
        {notifications.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">{SETTINGS_COPY.notifications.empty}</p>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {notifications.map((notification) => (
              <button
                key={notification.id}
                type="button"
                onClick={() => void markRead(notification.id)}
                className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-hover"
              >
                <span
                  className={cn(
                    "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-surface-inset",
                    notification.readAt ? "text-muted-foreground" : "text-foreground",
                  )}
                >
                  <Bell weight="bold" className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium">
                    {NOTIFICATION_TYPE_LABELS[notification.type] ?? notification.type}
                  </p>
                  <p className="mt-0.5 tabular-nums text-xs text-muted-foreground">{notification.generationId}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatter.format(new Date(notification.createdAt))}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {notification.readAt ? SETTINGS_COPY.notifications.read : SETTINGS_COPY.notifications.unread}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
