import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";
import { Button } from "@/ui/button";

import type { MediaKind } from "@/lib/media/types";
export function StudioLink({
  kind = "video",
  label = "Open studio",
  className,
}: { kind?: MediaKind; label?: string; className?: string } = {}) {
  return (
    <Button asChild size="cta-sm" className={className}>
      <Link href={`/create/${kind}`}>
        {label}
        <ArrowUpRightIcon weight="bold" className="size-3.5" aria-hidden />
      </Link>
    </Button>
  );
}
