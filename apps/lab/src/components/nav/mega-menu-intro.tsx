import { Link } from "@/components/link";
import { ArrowUpRightIcon as ArrowUpRight } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import type { MegaMenuIntroProps } from "./types";

export function MegaMenuIntro({ menu, onClose }: MegaMenuIntroProps) {
  return (
    <div className="flex flex-col border-b border-border p-5">
      <div>
        <h2 className="text-[1.375rem] font-medium leading-[1.15] tracking-[-0.03em]">{menu.title}</h2>
        <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted-foreground">{menu.description}</p>
      </div>
      <Button
        asChild
        variant="outline"
        className="mt-4 w-fit rounded-lg border-transparent bg-surface-inset hover:bg-surface-hover hover:text-foreground"
      >
        <Link href={menu.href} onClick={onClose}>
          {menu.cta}
          <ArrowUpRight weight="bold" className="size-3.5" />
        </Link>
      </Button>
    </div>
  );
}
