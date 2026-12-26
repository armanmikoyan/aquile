import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";
import { Button } from "@/ui/button";

export function StudioLink({ label = "Open studio" }: { label?: string }) {
  return (
    <Button asChild variant="secondary" size="compact">
      <Link href="/create/video">
        {label}
        <ArrowUpRightIcon weight="bold" className="size-3.5" aria-hidden />
      </Link>
    </Button>
  );
}
