import { Link } from "@/components/link";
import { SignOutIcon as LogOut } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { ACCOUNT_LINKS, ACCOUNT_MENU_COPY, ACCOUNT_PANE_ITEM_CLASS } from "./constants";
import { CreditsCard } from "./credits-card";
import type { SidebarInlinePaneProps } from "./types";

export function SidebarInlinePane({
  pending,
  balance = 0,
  accountLinks = ACCOUNT_LINKS,
  onNavigate,
  onSignOut,
}: SidebarInlinePaneProps) {
  return (
    <div className="absolute inset-x-0 bottom-full z-20 mb-1.5 flex flex-col gap-0.5 rounded-lg border border-transparent bg-surface-inset p-1.5 shadow-[0_1.25rem_3rem_-0.75rem_rgba(0,0,0,0.85)]">
      <div className="px-0.5 py-0.5">
        <CreditsCard balance={balance} onNavigate={onNavigate} />
      </div>
      {accountLinks.map((item) => (
        <Link key={item.label} href={item.href} onClick={onNavigate} className={ACCOUNT_PANE_ITEM_CLASS}>
          <item.icon className="size-3.5" />
          {item.label}
        </Link>
      ))}
      <button
        type="button"
        disabled={pending}
        onClick={onSignOut}
        className={cn(ACCOUNT_PANE_ITEM_CLASS, "disabled:opacity-50")}
      >
        <LogOut className="size-3.5" />
        {ACCOUNT_MENU_COPY.signOut}
      </button>
    </div>
  );
}
