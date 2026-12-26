import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { COMPOSER_COPY } from "./constants";

export function ComposerSubmit() {
  return (
    <div className="ml-auto flex shrink-0 items-center gap-1.5">
      <Button
        type="submit"
        size="icon-lg"
        className="size-control max-lg:rounded-full transition-colors"
        aria-label={COMPOSER_COPY.submit}
      >
        <ArrowRight aria-hidden weight="bold" className="size-4.5" />
      </Button>
    </div>
  );
}
