import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Slot } from "radix-ui";

// Touch sheets already dim the page. Keep their trigger at its resting colour.
const EXPANDED = "lg:pointer-fine:aria-expanded:bg-surface-hover lg:pointer-fine:aria-expanded:text-foreground";
const OUTLINE = `bg-surface text-foreground hover:bg-surface-hover ${EXPANDED}`;
const GHOST = `hover:bg-surface-hover hover:text-foreground ${EXPANDED}`;

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg max-lg:text-label text-xs font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,opacity,transform] outline-none select-none duration-120 active:duration-80 focus-visible:ring-2 focus-visible:ring-foreground/50 aria-[haspopup=menu]:focus-visible:border-transparent aria-[haspopup=menu]:focus-visible:bg-surface-hover aria-[haspopup=menu]:focus-visible:ring-0 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-danger/50 aria-invalid:ring-3 aria-invalid:ring-danger/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-brand text-brand-foreground hover:bg-brand-hover disabled:bg-surface-inset disabled:text-muted-foreground disabled:opacity-100",
        outline: OUTLINE,
        subtle: cn(OUTLINE, "bg-surface text-foreground hover:bg-surface-hover hover:text-foreground"),
        line: cn(OUTLINE, "bg-transparent text-foreground hover:bg-surface-hover"),
        secondary: `bg-surface-inset text-foreground hover:bg-surface-hover ${EXPANDED}`,
        ghost: GHOST,
        quiet: cn(GHOST, "text-muted-foreground hover:bg-surface-hover hover:text-foreground"),
        destructive:
          "bg-danger/20 text-danger hover:bg-danger/30 focus-visible:border-danger/40 focus-visible:ring-danger/40",
        link: "text-foreground underline-offset-4 hover:underline",
      },
      size: {
        default: "max-lg:h-9 h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 px-2 in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "max-lg:h-control-sm h-7 gap-1 px-2.5 in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        filter: "h-filter gap-2 px-2.5",
        lg: "h-control max-lg:text-label gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        cta: "h-action gap-1.5 px-3 text-sm max-lg:text-sm font-semibold lg:px-4",
        compact:
          "h-control-sm gap-1.5 px-2.5 relative max-lg:text-label max-lg:after:absolute max-lg:after:-inset-y-1.5 max-lg:after:inset-x-0 lg:h-9 lg:px-3",
        "cta-sm": "h-control gap-1.5 px-3 text-xs font-medium",
        "cta-xs": "h-control-sm gap-1.5 px-3 text-xs font-medium",
        icon: "size-8",
        "icon-xs": "size-6 in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
