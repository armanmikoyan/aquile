import { Link } from "@/components/link";
import { SignOutIcon as LogOut } from "@phosphor-icons/react/ssr";
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/ui/dropdown-menu";
import { ACCOUNT_LINKS, ACCOUNT_MENU_COPY } from "./constants";
import { AccountAvatar } from "./account-avatar";
import { CreditsCard } from "./credits-card";
import type { AccountMenuProps } from "./types";

export function AccountMenu({
  side,
  align,
  email,
  avatarUrl,
  balance = 0,
  accountLinks = ACCOUNT_LINKS,
  onSignOut,
  onPointerEnter,
  onPointerLeave,
  pending,
}: AccountMenuProps) {
  return (
    <DropdownMenuContent
      side={side}
      align={align}
      sideOffset={8}
      className="w-60 p-1"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <DropdownMenuLabel className="flex h-auto items-center gap-2.5 py-1.5">
        <AccountAvatar avatarUrl={avatarUrl} />
        <span className="min-w-0">
          <span className="block truncate font-semibold text-foreground">{ACCOUNT_MENU_COPY.account}</span>
          <span className="mt-0.5 block truncate font-normal text-muted-foreground">
            {email ?? ACCOUNT_MENU_COPY.signedOut}
          </span>
        </span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <div className="px-1 py-1">
        <CreditsCard balance={balance} />
      </div>
      <DropdownMenuSeparator />
      {accountLinks.map((item) => (
        <DropdownMenuItem key={item.label} asChild>
          <Link href={item.href}>
            <item.icon className="size-4 text-muted-foreground" />
            {item.label}
          </Link>
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem disabled={pending} onSelect={() => onSignOut()}>
        <LogOut className="size-4 text-muted-foreground" />
        {ACCOUNT_MENU_COPY.signOut}
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}
