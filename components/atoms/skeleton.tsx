import type { ComponentProps, ReactNode } from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const skeletonVariants = cva("relative block overflow-hidden", {
  variants: {
    tone: {
      neutral: "bg-[#dce7e4] dark:bg-slate-700",
      soft: "bg-[#edf3f1] dark:bg-slate-800",
      brand: "bg-[#cbded8] dark:bg-slate-600",
      muted: "bg-[#e4ecea] dark:bg-slate-800",
    },
    radius: {
      none: "rounded-none",
      sm: "rounded-[3px]",
      md: "rounded-[5px]",
      lg: "rounded-lg",
      full: "rounded-full",
    },
    border: {
      subtle: "border border-slate-900/5 dark:border-white/10",
      accent: "border border-current/20",
      muted: "border border-slate-200/70 dark:border-slate-800/60",
    },
    inset: { true: "shadow-inner" },
  },
  defaultVariants: { tone: "neutral", radius: "md" },
})

export type SkeletonProps = ComponentProps<"div"> &
  VariantProps<typeof skeletonVariants> & {
    as?: "div" | "span"
    shimmer?: boolean
  }

export function Skeleton({
  as: Element = "div",
  className,
  tone,
  radius,
  border,
  inset,
  shimmer = true,
  ...props
}: SkeletonProps) {
  return (
    <Element
      data-slot="skeleton"
      {...props}
      data-skeleton=""
      data-shimmer={shimmer ? "" : undefined}
      aria-hidden="true"
      className={cn(
        skeletonVariants({ tone, radius, border, inset }),
        className,
      )}
    />
  )
}

/** Keep each line's full line box, including the space above and below the text. */
export function SkeletonLine({ className }: { className?: string }) {
  return (
    <span
      className={cn("flex h-lh min-w-0 items-center", className)}
      aria-hidden="true"
    >
      <Skeleton as="span" radius="sm" className="h-[0.75em] w-full" />
    </span>
  )
}

/** Announce a loading region once. Its shapes never become focus or reading stops. */
export function SkeletonRegion({
  page = false,
  label,
  className,
  children,
}: {
  page?: boolean
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <>
      <span className="sr-only" role="status">
        {label}
      </span>
      <div
        data-skeleton-region={page ? "page" : ""}
        aria-busy="true"
        aria-hidden="true"
        inert
        className={className}
      >
        {children}
      </div>
    </>
  )
}
