import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

// Touch target: 40px on fine pointers (mouse/trackpad), 44px on coarse
// pointers (touch), per frontend/CLAUDE.md.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none motion-reduce:transition-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        // For an outline/ghost button sitting on a dark brand-deep/brand-deeper
        // band, where plain `outline`/`ghost` (built for a light background)
        // would be invisible. Focus ring is white-ish, not --ring (the green
        // primary), since --ring would disappear against a dark background.
        "outline-inverted":
          "border-on-deep/40 bg-transparent text-on-deep hover:bg-on-deep/10 aria-expanded:bg-on-deep/10 focus-visible:border-on-deep focus-visible:ring-on-deep/50",
        "ghost-inverted":
          "border-transparent text-on-deep hover:bg-on-deep/10 aria-expanded:bg-on-deep/10 focus-visible:border-on-deep focus-visible:ring-on-deep/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "border-none text-primary underline-offset-4 hover:underline",
        highlight: "bg-highlight text-highlight-foreground hover:bg-highlight/80",
      },
      size: {
        default: "h-10 gap-1.5 px-3 pointer-coarse:h-11",
        sm: "h-10 gap-1 px-2.5 text-[0.8rem] pointer-coarse:h-11",
        lg: "h-10 gap-1.5 px-4 pointer-coarse:h-11",
        icon: "size-10 pointer-coarse:size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type BaseButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }

// Overload 1: an icon-only button (size="icon" as a literal) must pass an
// aria-label. Overload 2: every other call keeps its normal, loose typing —
// including callers that forward `size` as a variable (AlertDialogAction,
// SheetContent's close button), which can't be narrowed to a literal.
function Button(
  props: Omit<BaseButtonProps, "size" | "aria-label"> & {
    size: "icon"
    "aria-label": string
  }
): React.ReactElement
function Button(props: BaseButtonProps): React.ReactElement
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: BaseButtonProps) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
