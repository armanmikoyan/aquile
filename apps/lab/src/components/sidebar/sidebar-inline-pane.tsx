import { NAVIGATION_ROW, NAVIGATION_ICON } from "@/ui/navigation-row";
import { Link } from "@/components/link";
import { SignOutIcon as LogOut } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { ACCOUNT_LINKS, ACCOUNT_MENU_COPY } from "./constants";
import { CreditsCard } from "./credits-card";
import type { SidebarInlinePaneProps } from "./types";

const ACCOUNT_PANE_ITEM_CLASS = cn(NAVIGATION_ROW, "transition-colors hover:bg-surface-hover");

export function SidebarInlinePane({
  pending,
  balance,
  accountLinks = ACCOUNT_LINKS,
  onNavigate,
  onSignOut,
}: SidebarInlinePaneProps) {
  return (
    <div className="flex flex-col gap-1">
      <CreditsCard balance={balance} onNavigate={onNavigate} />
      {accountLinks.map((item) => (
        <Link key={item.label} href={item.href} onClick={onNavigate} className={ACCOUNT_PANE_ITEM_CLASS}>
          <item.icon weight="regular" strokeWidth={1.8} className={NAVIGATION_ICON} />
          {item.label}
        </Link>
      ))}
      <button
        type="button"
        disabled={pending}
        onClick={onSignOut}
        className={cn(ACCOUNT_PANE_ITEM_CLASS, "disabled:opacity-50")}
      >
        <LogOut weight="regular" strokeWidth={1.8} className={NAVIGATION_ICON} />
        {ACCOUNT_MENU_COPY.signOut}
      </button>
    </div>
  );
}
