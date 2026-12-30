import { ModelBadge } from "@/components/model/model-badge";
import { CircleNotchIcon as LoaderCircle } from "@phosphor-icons/react/ssr";
import { OAUTH_PROVIDERS } from "@/lib/auth/oauth/constants";
import { ProviderIcon } from "@/components/auth/provider-icon";
import { Button } from "@/ui/button";
import { loginCopy } from "./constants";
import type { LoginOAuthButtonsProps } from "./types";

export function LoginOAuthButtons({ pending, onSelect, lastUsed }: LoginOAuthButtonsProps) {
  return (
    <>
      <div className="mt-7 grid gap-2.5 lg:mt-8 [@container_login_(height<38rem)]:mt-2 [@container_login_(height<38rem)]:gap-2">
        {OAUTH_PROVIDERS.map((provider) => (
          <Button
            key={provider}
            type="button"
            variant="secondary"
            size="cta"
            className="relative w-full"
            onClick={() => onSelect(provider)}
            disabled={pending !== null}
            aria-busy={pending === provider}
          >
            <span className="flex items-center justify-center gap-2.5">
              <span className="grid place-items-center">
                {pending === provider ? (
                  <LoaderCircle weight="bold" className="size-5.5 animate-spin motion-reduce:animate-none" />
                ) : (
                  <ProviderIcon provider={provider} className="size-5.5" />
                )}
              </span>
              <span className="min-w-0 truncate">
                {pending === provider ? loginCopy.connecting : loginCopy[provider]}
              </span>
            </span>
            {lastUsed === provider && (
              <span className="absolute -top-1 right-3 flex">
                <ModelBadge label="Last used" />
              </span>
            )}
          </Button>
        ))}
      </div>

      <div className="my-5 flex items-center gap-3 lg:my-6 [@container_login_(height<38rem)]:my-1">
        <span className="h-px flex-1 bg-surface-hover" />
        <span className="text-xs text-muted-foreground">{loginCopy.or}</span>
        <span className="h-px flex-1 bg-surface-hover" />
      </div>
    </>
  );
}
