import Link from "next/link";
import Image from "next/image";
import { Button } from "@/ui/button";
import { MARK_SRC } from "@/components/brand/constants";

type Props = { missing: true; retry?: never } | { missing?: false; retry: () => void };

export function PageFallback({ missing, retry }: Props) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-page py-5 text-center">
      {missing ? (
        <Image
          src="/images/empty/404-desktop.webp"
          alt="404"
          loading="eager"
          width={1586}
          height={992}
          unoptimized
          className="h-auto w-full max-w-[min(990px,135svh)] object-cover mask-x-from-86% mask-t-from-92% mask-b-from-76% max-sm:portrait:aspect-[10/7] max-sm:portrait:mask-x-from-94% max-h-[max(9rem,100svh_-_15rem)] [@media(max-height:32rem)]:max-w-[max(14rem,calc(250svh_-_35rem))]"
        />
      ) : (
        <Image src={MARK_SRC} alt="Aquile.ai" width={96} height={96} unoptimized className="object-contain" />
      )}
      <h1 className="mt-3 section-title lg:text-login-title">
        {missing ? "Page not found" : "This page couldn’t load"}
      </h1>
      <p className="mt-1.5 max-w-sm text-balance supporting-label sm:text-xs">
        {missing
          ? "The link may be incorrect or the page may have moved."
          : "Try again, or return home and open the page from there."}
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {missing ? (
          <Button asChild size="cta-sm" className="max-sm:text-label">
            <Link prefetch={false} href="/explore">
              Browse Explore
            </Link>
          </Button>
        ) : (
          <Button size="cta-sm" className="max-sm:text-label" onClick={retry}>
            Try again
          </Button>
        )}
        <Button asChild size="cta-sm" className="max-sm:text-label" variant="secondary">
          <Link prefetch={false} href="/">
            Go home
          </Link>
        </Button>
      </div>
    </main>
  );
}
