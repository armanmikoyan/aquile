import { Link } from "@/components/link";
import { SignOutIcon as LogOut } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { ACCOUNT_LINKS, ACCOUNT_MENU_COPY, ACCOUNT_PANE_ITEM_CLASS } from "./constants";
import { CreditsCard } from "./credits-card";
import type { SidebarInlinePaneProps } from "./types";

export function SidebarInlinePane({
  pending,
  balance,
  accountLinks = ACCOUNT_LINKS,
  onNavigate,
  onSignOut,
}: SidebarInlinePaneProps) {
  return (
    <div className="flex flex-col gap-0.5">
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
