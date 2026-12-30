import { ModelBadge } from "@/components/model/model-badge";
import { ArrowRightIcon as ArrowRight, CircleNotchIcon as LoaderCircle } from "@phosphor-icons/react/ssr";
import { motion } from "motion/react";
import { cn } from "cn";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { loginCopy } from "./constants";
import type { LoginEmailStepProps } from "./types";

export function LoginEmailStep({
  active,
  lastUsed,
  email,
  emailValid,
  emailInputRef,
  pending,
  cooldown,
  emailBlocked,
  transition,
  onEmailChange,
  onSubmit,
}: LoginEmailStepProps) {
  return (
    <motion.form
      onSubmit={onSubmit}
      aria-hidden={!active}
      inert={!active}
      initial={false}
      animate={{ opacity: active ? 1 : 0, x: active ? 0 : 14 }}
      transition={transition}
      className={cn("col-start-1 row-start-1", !active && "pointer-events-none opacity-0")}
    >
      <label htmlFor="email" className="text-xs font-normal text-muted-foreground">
        {loginCopy.emailLabel}
      </label>
      {lastUsed && (
        <span className="ml-2 inline-flex align-middle">
          <ModelBadge label="Last used" />
        </span>
      )}
      <Input
        ref={emailInputRef}
        id="email"
        type="email"
        autoComplete="email"
        placeholder={loginCopy.emailPlaceholder}
        value={email}
        onChange={onEmailChange}
        required
        disabled={pending !== null}
        className="mt-2 h-action w-full rounded-lg border-transparent bg-surface-inset text-base placeholder:text-muted-foreground lg:text-xs [@container_login_(height<38rem)]:mt-1.5"
      />
      <Button
        type="submit"
        size="cta"
        className="mt-3 w-full [@container_login_(height<38rem)]:mt-1.5"
        disabled={!emailValid || pending !== null || cooldown > 0 || emailBlocked}
        aria-busy={pending === "email"}
      >
        {pending === "email" ? loginCopy.sending : loginCopy.sendCode}
        {pending === "email" ? (
          <LoaderCircle weight="bold" className="size-3.5 animate-spin motion-reduce:animate-none" />
        ) : (
          <ArrowRight weight="bold" className="size-3.5" />
        )}
      </Button>
    </motion.form>
  );
}
