import { Link } from "@/components/link";
import { loginCopy } from "./constants";
import type { LoginFeedbackProps } from "./types";

export function LoginFeedback({ error, step, pending, resending, cooldown, limitedByServer }: LoginFeedbackProps) {
  const showCooldown = pending === null && !resending && cooldown > 0 && (step === "email" || limitedByServer);

  return (
    <div className="mt-6 text-center [@container_login_(height<38rem)]:mt-2">
      <div aria-live="polite" className="text-xs leading-relaxed not-empty:mb-1 lg:min-h-5">
        {error ? (
          <p role="alert" className="text-danger">
            {error}
          </p>
        ) : showCooldown ? (
          <p role="status" className="text-muted-foreground">
            {loginCopy.cooldownBefore}
            <span className="tabular-nums text-brand-secondary">{cooldown}s</span>
            {loginCopy.cooldownAfter}
          </p>
        ) : null}
      </div>

      <p className="text-label leading-snug text-muted-foreground">
        <span className="block">{loginCopy.termsBefore}</span>
        <Link href="/terms" className="underline underline-offset-4">
          {loginCopy.terms}
        </Link>
        {loginCopy.termsAnd}
        <Link href="/privacy" className="underline underline-offset-4">
          {loginCopy.privacy}
        </Link>
        {loginCopy.termsAfter}
      </p>
    </div>
  );
}
