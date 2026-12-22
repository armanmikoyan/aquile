import { ArrowUpIcon as ArrowUp } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { COMPOSER_COPY } from "./constants";

export function ComposerSubmit() {
  return (
    <div className="ml-auto flex items-center gap-1.5">
      <Button
        type="submit"
        size="icon-lg"
        className="size-11 md:size-9 transition-colors"
        aria-label={COMPOSER_COPY.submit}
      >
        <ArrowUp weight="bold" className="size-4" strokeWidth={2.4} />
      </Button>
    </div>
  );
}
