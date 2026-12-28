"use client";

import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react/ssr";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/ui/dropdown-menu";
import { Button } from "@/ui/button";
import { Link } from "@/components/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { SETTINGS_NAV } from "./constants";

export function SettingsNav() {
  const pathname = usePathname();
  const current = SETTINGS_NAV.find((item) => item.href === pathname) ?? SETTINGS_NAV[0];

  return (
    <nav
      aria-label="Settings sections"
      className="-mx-0.5 flex gap-0.5 overflow-x-auto px-0.5 py-0.5 lg:sticky lg:top-14 lg:m-0 lg:flex-col lg:gap-1 lg:self-start lg:overflow-visible lg:p-0"
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="filter" className="w-full md:hidden">
            <current.icon className="size-4 text-muted-foreground" />
            {current.label}
            <CaretDownIcon className="ml-auto size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent aria-label="Settings sections">
          {SETTINGS_NAV.map((item) => (
            <DropdownMenuItem asChild key={item.key}>
              <Link href={item.href} aria-current={current === item ? "page" : undefined}>
                <item.icon className="size-4 text-muted-foreground" />
                {item.label}
                {current === item && <CheckIcon weight="bold" aria-hidden className="ml-auto size-4 text-brand" />}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {SETTINGS_NAV.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;

        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "hidden md:flex h-filter shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground lg:gap-2 lg:px-2.5",
              active && "bg-surface-inset text-foreground",
            )}
          >
            <Icon
              weight={active ? "bold" : "regular"}
              className={cn("size-3.5", active && "text-foreground")}
              strokeWidth={1.8}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
