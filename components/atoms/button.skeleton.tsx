import * as React from "react"
import type { VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

import { buttonVariants } from "./button"
import { Skeleton, type SkeletonProps } from "./skeleton"

type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>

const toneByVariant: Record<ButtonVariant, SkeletonProps["tone"]> = {
  default: "brand",
  destructive: "brand",
  success: "brand",
  outline: "soft",
  secondary: "soft",
  ghost: "soft",
  link: "soft",
}

interface ButtonSkeletonProps
  extends
    Omit<React.ComponentProps<typeof Skeleton>, "children">,
    VariantProps<typeof buttonVariants> {
  labelWidth?: number | string
  icon?: boolean
}

export function ButtonSkeleton({
  className,
  variant = "default",
  size = "default",
  tone,
  labelWidth,
  icon = false,
  ...props
}: ButtonSkeletonProps) {
  const resolvedSize = size ?? "default"
  const showIcon = icon || resolvedSize === "icon"
  const showLabel = resolvedSize !== "icon"
  return (
    <Skeleton
      data-slot="button-skeleton"
      tone={tone ?? toneByVariant[variant ?? "default"]}
      className={cn(
        buttonVariants({ variant: null, size: resolvedSize }),
        resolvedSize === "auto" && "min-h-5",
        "pointer-events-none cursor-default select-none border border-transparent",
        className,
      )}
      {...props}
    >
      {showIcon && (
        <svg
          aria-hidden
          className="size-4 rounded-[3px] bg-white/70 dark:bg-white/20"
        />
      )}
      {showLabel && (
        <span
          className="h-2.5 max-w-full rounded-[3px] bg-white/80 dark:bg-white/15"
          style={{ width: labelWidth ?? "6rem" }}
        />
      )}
    </Skeleton>
  )
}
