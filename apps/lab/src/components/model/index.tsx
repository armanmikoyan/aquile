import { ModelMark } from "./model-mark";
import type { ModelOptionProps } from "./types";

/** The one model row: mark, name, then the price chip. */
export function ModelOption({ vendor, name, price, markSize = "md" }: ModelOptionProps) {
  return (
    <>
      <ModelMark vendor={vendor} size={markSize} />
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className="w-full truncate font-medium text-foreground">{name}</span>
        {price ? <span className="shrink-0 tabular-nums text-muted-foreground">{price}</span> : null}
      </span>
    </>
  );
}
