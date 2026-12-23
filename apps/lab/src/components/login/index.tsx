"use client";

import { Link } from "@/components/link";
import { useReducedMotion } from "motion/react";
import { LogoLockup } from "@/components/brand";
import { loginCopy, STEP_SWAP } from "./constants";
import { useLogin } from "./hooks";
import { LoginCodeStep } from "./login-code-step";
import { LoginEmailStep } from "./login-email-step";
import { LoginFeedback } from "./login-feedback";
import { LoginHero } from "./login-hero";
import { LoginOAuthButtons } from "./login-oauth-buttons";
import type { LoginProps } from "./types";

export function Login({ next, initialError, hero = null, thumbnails = [] }: LoginProps) {
  const login = useLogin(next, initialError);
  const reduceMotion = useReducedMotion();
  const swap = reduceMotion ? { duration: 0 } : STEP_SWAP;

  return (
    <main className="max-lg:h-dvh max-lg:[container:login/size] lg:grid lg:grid-cols-[1.08fr_1fr]">
      <LoginHero hero={hero} thumbnails={thumbnails} />

      <section className="flex min-h-dvh flex-col">
        <div className="flex items-center justify-between gap-3 px-4 py-2 lg:hidden [@container_login_(height<38rem)]:py-0">
          <LogoLockup compact className="h-11 w-44 min-w-0 sm:w-56" />
          <Link href="/" className="flex h-11 shrink-0 items-center text-xs text-muted-foreground">
            {loginCopy.backToStudio}
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-3 sm:px-5 lg:py-2">
          <div className="w-full max-w-xl rounded-2xl bg-surface px-5 py-7 text-sm sm:px-7 lg:px-8 lg:py-10 lg:text-xs [@container_login_(height<38rem)]:py-2">
            <h2 className="text-[1.75rem] leading-tight tracking-[-0.05em] sm:text-[2rem] [@container_login_(height<38rem)]:text-[1.625rem] [@container_login_(height<38rem)]:leading-none">
              {loginCopy.title}
            </h2>

            <LoginOAuthButtons
              pending={login.resending ? "email" : login.pending}
              onSelect={(provider) => void login.continueWith(provider)}
            />

            <div className="relative grid grid-cols-1 max-lg:[&>form[aria-hidden=true]]:absolute max-lg:[&>form[aria-hidden=true]]:inset-x-0">
              <LoginEmailStep
                active={login.step === "email"}
                email={login.email}
                emailValid={login.emailValid}
                emailInputRef={login.emailInput}
                pending={login.pending}
                cooldown={login.cooldown}
                emailBlocked={login.emailBlocked}
                transition={swap}
                onEmailChange={login.handleEmailChange}
                onSubmit={login.sendCode}
              />

              <LoginCodeStep
                active={login.step === "code"}
                email={login.email}
                token={login.token}
                pending={login.pending}
                resending={login.resending}
                cooldown={login.cooldown}
                emailBlocked={login.emailBlocked}
                refocus={login.refocus}
                restart={login.restart}
                transition={swap}
                onTokenChange={login.setToken}
                onComplete={(code) => void login.submitCode(code)}
                onUseDifferentEmail={login.useDifferentEmail}
                onResend={() => void login.requestCode("resend")}
              />
            </div>

            <LoginFeedback
              error={login.error}
              step={login.step}
              pending={login.pending}
              resending={login.resending}
              cooldown={login.cooldown}
              limitedByServer={login.limitedByServer}
            />
          </div>
        </div>

        <div className="p-3 text-center text-xs text-muted-foreground lg:hidden [@container_login_(height<38rem)]:hidden">
          {loginCopy.footer}
        </div>
      </section>
    </main>
  );
}
