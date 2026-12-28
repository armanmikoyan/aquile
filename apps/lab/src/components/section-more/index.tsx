import { ArrowUpRightIcon as ArrowUpRight } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";
import { cn } from "cn";
import { Button } from "@/ui/button";
import type { SectionMoreProps } from "./types";

export function SectionMore({ href, label, className }: SectionMoreProps) {
  return (
    <div className={cn("mt-5 flex justify-center", className)}>
      <Button
        asChild
        variant="line"
        size="cta"
        className="min-w-48 gap-2 bg-brand/10 text-brand backdrop-blur-lg hover:bg-brand/20 hover:text-brand"
      >
        <Link href={href}>
          {label}
          <ArrowUpRight weight="bold" aria-hidden className="size-[1em]" />
        </Link>
      </Button>
    </div>
  );
}
