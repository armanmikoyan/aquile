"use client";

import { Link } from "@/components/link";
import { useReducedMotion } from "motion/react";
import { BrandMark, LogoLockup } from "@/components/brand";
import { loginCopy, STEP_SWAP } from "./constants";
import { useLogin } from "./hooks";
import { LoginCodeStep } from "./login-code-step";
import { LoginEmailStep } from "./login-email-step";
import { LoginFeedback } from "./login-feedback";
import { LoginHero } from "./login-hero";
import { LoginOAuthButtons } from "./login-oauth-buttons";
import type { LoginProps } from "./types";

export function Login({ next, initialError, hero = null, thumbnails = [] }: LoginProps) {
  return (
    <main className="flex min-h-dvh w-full flex-col">
      <header className="flex min-h-18 items-center justify-between gap-3 px-4 sm:px-8">
        <LogoLockup className="h-10 w-36 sm:w-41" />
        <Link href="/" className="text-xs text-muted-foreground">
          {loginCopy.backToStudio}
        </Link>
      </header>
      <div className="grid flex-1 items-center px-4 py-4 md:px-8">
        <div
          className={`mx-auto grid w-full max-w-7xl justify-items-center gap-4 md:gap-8 [&>section]:w-full [&>section]:max-w-[416px] md:[&>section]:max-w-[clamp(20rem,44svh,28rem)] ${hero || thumbnails.length ? "md:grid-cols-2" : ""}`}
        >
          <LoginHero hero={hero} thumbnails={thumbnails} />
          <section className="grid min-w-0 items-center border border-border bg-surface px-4 sm:px-6 lg:px-8">
            <LoginForm next={next} initialError={initialError} />
          </section>
        </div>
      </div>
      <footer className="py-4 text-center text-xs text-muted-foreground">{loginCopy.copyright}</footer>
    </main>
  );
}

export function LoginForm({ next, initialError, showLogo }: LoginProps & { showLogo?: boolean }) {
  const login = useLogin(next, initialError);
  const reduceMotion = useReducedMotion();
  const swap = reduceMotion ? { duration: 0 } : STEP_SWAP;

  return (
    <div className={`w-full py-6 text-xs ${showLogo ? "max-w-xl px-5 sm:px-7 lg:px-8 lg:py-8" : ""}`}>
      <h2 className="page-title lg:text-section">
        {showLogo && <BrandMark className="mr-2 inline-block size-7 align-middle sm:size-9" />}
        {loginCopy.title}
      </h2>

      <LoginOAuthButtons
        lastUsed={login.lastUsed}
        pending={login.resending ? "email" : login.pending}
        onSelect={(provider) => void login.continueWith(provider)}
      />

      <div className="relative grid grid-cols-1 max-lg:[&>form[aria-hidden=true]]:absolute max-lg:[&>form[aria-hidden=true]]:inset-x-0">
        <LoginEmailStep
          lastUsed={login.lastUsed === "email"}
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
  );
}
