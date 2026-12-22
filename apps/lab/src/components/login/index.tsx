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
    <main className="min-h-[calc(100dvh-var(--consent-height,0px))] lg:grid lg:grid-cols-[1.08fr_1fr]">
      <LoginHero hero={hero} thumbnails={thumbnails} />

      <section className="flex min-h-[calc(100dvh-var(--consent-height,0px))] flex-col">
        <div className="flex items-center justify-between p-3 lg:hidden">
          <LogoLockup compact className="w-44 sm:w-56" />
          <Link href="/" className="text-xs text-muted-foreground">
            {loginCopy.backToStudio}
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-3 py-4 sm:px-5 sm:py-10">
          <div className="w-full max-w-md rounded-2xl bg-surface px-4 py-5 sm:px-6 sm:py-9 text-sm lg:text-xs">
            <h2 className="text-[1.75rem] tracking-[-0.05em]">{loginCopy.title}</h2>

            <LoginOAuthButtons
              pending={login.resending ? "email" : login.pending}
              onSelect={(provider) => void login.continueWith(provider)}
            />

            <div className="grid">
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

        <div className="p-5 text-center text-xs text-muted-foreground lg:hidden">{loginCopy.footer}</div>
      </section>
    </main>
  );
}
