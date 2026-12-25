import Image from "next/image";
import { Link } from "@/components/link";
import { cn } from "cn";
import {
  BRAND_COPY,
  LOCKUP_HEIGHT,
  LOCKUP_SRC,
  LOCKUP_WIDTH,
  MARK_DARK_EYES_SRC,
  MARK_SIZE,
  MARK_SRC,
  WORDMARK_SRC,
} from "./constants";
import type { BrandMarkProps, LogoLockupProps } from "./types";

export function BrandMark({ darkEyes = false, className }: BrandMarkProps) {
  return (
    <Image
      src={darkEyes ? MARK_DARK_EYES_SRC : MARK_SRC}
      alt=""
      aria-hidden="true"
      width={MARK_SIZE}
      height={MARK_SIZE}
      unoptimized
      loading="eager"
      className={cn("shrink-0 object-contain", className)}
    />
  );
}

export function LogoLockup({ className, href = "/", compact = false }: LogoLockupProps) {
  return (
    <Link href={href} className={cn("group flex items-center", className)} aria-label={BRAND_COPY.home}>
      <Image
        src={LOCKUP_SRC}
        alt=""
        width={LOCKUP_WIDTH}
        height={LOCKUP_HEIGHT}
        unoptimized
        loading="eager"
        className={cn("h-auto w-auto max-w-full", compact ? "max-h-12" : "max-h-18")}
      />
    </Link>
  );
}

export function BrandWordmark({ className }: BrandMarkProps) {
  return <Image src={WORDMARK_SRC} alt="" width={403} height={128} unoptimized className={className} />;
}

export function FooterLogo() {
  return (
    <Link href="/" aria-label={BRAND_COPY.home} className="inline-flex items-center gap-1.5">
      <BrandMark className="size-10" />
      <BrandWordmark className="h-11 w-auto" />
    </Link>
  );
}
