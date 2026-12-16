import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-[5px] whitespace-nowrap text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/40 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "border border-[color:var(--brand-1)/0.35] bg-[color:var(--brand-1)] text-white shadow-[0_14px_28px_-18px_rgba(7,78,134,0.45)] hover:brightness-105 hover:shadow-[0_18px_36px_-18px_rgba(7,78,134,0.35)] active:brightness-95 focus-visible:border-[color:var(--brand-1)/0.55] focus-visible:ring-[color:var(--brand-1)/0.35]",
        destructive:
          "border border-red-500/40 bg-red-500 text-white shadow-[0_14px_30px_-18px_rgba(248,113,113,0.45)] hover:bg-red-600 hover:shadow-[0_18px_40px_-20px_rgba(248,113,113,0.4)] focus-visible:ring-red-300/50",
        success:
          "border border-emerald-500/40 bg-emerald-500 text-white shadow-[0_14px_28px_-18px_rgba(52,211,153,0.4)] hover:bg-emerald-600 hover:shadow-[0_18px_36px_-18px_rgba(16,185,129,0.4)] focus-visible:ring-emerald-300/50",
        outline:
          "border border-[color:var(--brand-1)/0.32] bg-white/85 text-slate-900 shadow-[0_10px_24px_-18px_rgba(7,58,104,0.35)] hover:bg-[color:var(--brand-1)/0.06] hover:text-slate-900 focus-visible:border-[color:var(--brand-1)/0.55] focus-visible:ring-[color:var(--brand-1)/0.25] dark:bg-input/40 dark:text-white",
        secondary:
          "border border-slate-200/60 bg-slate-100 text-slate-800 shadow-[0_12px_26px_-20px_rgba(15,23,42,0.35)] hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-100",
        ghost:
          "border border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/60",
        link: "underline-offset-[6px] text-[color:var(--brand-1)] hover:underline focus-visible:underline",
      },
      size: {
        auto: "h-auto",
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 px-3 has-[>svg]:px-2.5 gap-1.5",
        lg: "h-11 px-6 has-[>svg]:px-4",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  pending = false,
  pendingLabel,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Retain the action's label and dimensions while it runs. */
    pending?: boolean
    /** Size to the wider label so nearby fields stay put. */
    pendingLabel?: string
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(
        buttonVariants({ variant, size }),
        pending && "relative overflow-hidden disabled:opacity-90",
        className,
      )}
      {...props}
      {...(pending && {
        disabled: true,
        "aria-busy": true,
        "data-shimmer": "",
      })}
    >
      {pendingLabel && !asChild ? (
        <ButtonLabel active={pending} alternate={pendingLabel}>
          {children}
        </ButtonLabel>
      ) : (
        children
      )}
    </Comp>
  )
}

/** Keep the wider of the resting and feedback labels in the layout. */
export function ButtonLabel({
  active,
  alternate,
  children,
}: {
  active: boolean
  alternate: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <span className="inline-grid min-w-0 place-items-center">
      <span
        aria-hidden={active}
        className="col-start-1 row-start-1 inline-flex items-center gap-2 aria-hidden:invisible"
      >
        {children}
      </span>
      <span
        aria-hidden={!active}
        className="col-start-1 row-start-1 aria-hidden:invisible"
      >
        {alternate}
      </span>
    </span>
  )
}

export { Button, buttonVariants }
