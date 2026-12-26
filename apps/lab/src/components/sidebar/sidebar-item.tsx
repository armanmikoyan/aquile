import { NAVIGATION_ROW, NAVIGATION_ICON } from "@/ui/navigation-row";
import { Link } from "@/components/link";
import { cn } from "cn";
import { RailTooltip } from "./rail-tooltip";
import type { SidebarItemProps } from "./types";

export function SidebarItem({
  label,
  href,
  icon: Icon,
  iconClassName,
  active,
  expanded,
  rail,
  onNavigate,
  onHover,
}: SidebarItemProps) {
  return (
    <div className="relative w-full shrink-0">
      <RailTooltip expanded={expanded} label={label}>
        <Link
          href={href}
          aria-label={label}
          aria-current={active ? "page" : undefined}
          onClick={onNavigate}
          onPointerEnter={(event) => onHover?.(event.currentTarget)}
          className={cn(
            NAVIGATION_ROW,
            "group relative shrink-0 self-center after:absolute after:inset-x-0 after:-inset-y-0.5 lg:after:-inset-y-0.75 transition-[max-width,height,background-color,color] duration-260 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
            expanded ? (rail ? "max-w-45" : "max-w-full") : "max-w-9",
            active && "bg-surface-inset text-brand hover:text-brand",
          )}
        >
          <Icon weight="regular" className={cn(NAVIGATION_ICON, !active && iconClassName)} strokeWidth={1.8} />
          <span
            className={cn(
              "truncate transition-opacity duration-200 motion-reduce:transition-none",
              expanded ? "opacity-100" : "opacity-0",
            )}
          >
            {label}
          </span>
        </Link>
      </RailTooltip>
      {active ? (
        <span aria-hidden="true" className="absolute inset-y-marker -left-2.5 w-0.5 rounded-full bg-brand" />
      ) : null}
    </div>
  );
}
