import { ArrowClockwiseIcon } from "@phosphor-icons/react/ssr";
import { retrySession } from "@/components/auth/hooks";
import { AccountRowLabel } from "./account-row-label";
import { RailTooltip } from "./rail-tooltip";

const label = "Retry session";

export function AccountRetry({ expanded, className }: { expanded: boolean; className: string }) {
  return (
    <RailTooltip expanded={expanded} label={label}>
      <button type="button" className={className} aria-label={label} onClick={retrySession}>
        <ArrowClockwiseIcon className="size-4 shrink-0" />
        <AccountRowLabel visible={expanded} tone="inherit">
          {label}
        </AccountRowLabel>
      </button>
    </RailTooltip>
  );
}
