import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";
import { Button } from "@/ui/button";

export function StudioLink({
  label = "Open studio",
  variant = "default",
}: {
  label?: string;
  variant?: "default" | "secondary";
}) {
  return (
    <Button asChild size="cta-sm" variant={variant}>
      <Link href="/create/video">
        {label}
        <ArrowUpRightIcon weight="bold" className="size-3.5" aria-hidden />
      </Link>
    </Button>
  );
}
