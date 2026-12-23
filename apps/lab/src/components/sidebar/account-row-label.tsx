import { cn } from "cn";
import type { AccountRowLabelProps } from "./types";

export function AccountRowLabel({ children, visible = true, tone = "strong" }: AccountRowLabelProps) {
  return (
    <span
      className={cn(
        "min-w-0 flex-1 transition-opacity duration-200 motion-reduce:transition-none",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      <span
        className={cn(
          "block truncate text-xs leading-[1.125rem] font-semibold",
          tone === "strong" && "text-foreground",
        )}
      >
        {children}
      </span>
    </span>
  );
}
