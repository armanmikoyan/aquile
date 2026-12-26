import Image from "next/image";
import { Link } from "@/components/link";
import { cn } from "cn";
import { BRAND_COPY, MARK_SIZE, MARK_SRC, WORDMARK_SRC } from "./constants";
import type { BrandMarkProps, LogoLockupProps } from "./types";

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <Image
      src={MARK_SRC}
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
      <span className={cn("flex w-full items-center gap-[4%]", compact ? "max-w-48" : "max-w-72")}>
        <BrandMark className="h-auto w-[22%]" />
        <BrandWordmark className="h-auto w-[74%]" />
      </span>
    </Link>
  );
}

export function BrandWordmark({ className }: BrandMarkProps) {
  return <Image src={WORDMARK_SRC} alt="" width={390} height={110} unoptimized className={className} />;
}

export function FooterLogo() {
  return (
    <Link href="/" aria-label={BRAND_COPY.home} className="inline-flex items-center gap-1.5">
      <BrandMark className="size-10" />
      <BrandWordmark className="h-auto w-36" />
    </Link>
  );
}
