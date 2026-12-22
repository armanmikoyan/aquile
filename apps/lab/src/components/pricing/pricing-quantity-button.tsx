export function QuantityButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-inset text-muted-foreground outline-none transition-colors hover:bg-surface-hover hover:text-foreground active:bg-surface-hover focus-visible:ring-3 focus-visible:ring-foreground/50 disabled:cursor-not-allowed disabled:opacity-30"
      {...props}
    >
      {children}
    </button>
  );
}
