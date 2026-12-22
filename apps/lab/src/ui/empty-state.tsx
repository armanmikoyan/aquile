import type { ReactNode } from "react";
import { cn } from "cn";
import type { Icon } from "@phosphor-icons/react";
import { ImageIcon, PlayIcon, WaveformIcon } from "@phosphor-icons/react/ssr";

/** A still, a frame and a waveform, without fetching example media for an empty library. */
export function MediaIllustration() {
  return (
    <div aria-hidden className="relative flex h-20 items-center justify-center text-muted-foreground">
      <div className="grid h-14 w-16 -rotate-12 place-items-center rounded-lg bg-surface-raised pr-2">
        <ImageIcon weight="duotone" className="size-8" />
      </div>
      <div className="relative z-10 -mx-3 -translate-y-1 rounded-xl bg-surface-hover px-3 py-2 text-brand shadow-floating">
        <svg viewBox="0 0 64 48" className="h-12 w-16">
          <path d="M0 2h64M0 46h64" strokeWidth="4" strokeDasharray="4 6" className="stroke-surface" />
          <PlayIcon x="18" y="10" weight="fill" size={28} />
        </svg>
      </div>
      <div className="grid h-14 w-16 rotate-12 place-items-center rounded-lg bg-surface-raised pl-2">
        <WaveformIcon weight="bold" className="size-8" />
      </div>
    </div>
  );
}

type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
} & ({ icon: Icon; illustration?: never } | { illustration: ReactNode; icon?: never });

export function EmptyState({ icon: Icon, illustration, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex min-h-72 flex-col items-center justify-center rounded-xl bg-surface px-4 py-10 text-center sm:min-h-88 sm:py-12",
        className,
      )}
    >
      {Icon ? <Icon aria-hidden weight="duotone" className="size-12 text-brand" /> : illustration}
      <h2 className="mt-5 text-balance text-2xl tracking-tight sm:text-3xl">{title}</h2>
      <p className="mt-2 max-w-md text-balance text-base leading-relaxed text-muted-foreground">{description}</p>
      {action ? <div className="mt-6 max-w-full">{action}</div> : null}
    </div>
  );
}
