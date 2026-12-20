import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export function Progress({ className, ...props }: ComponentProps<"progress">) {
  return (
    <progress
      data-slot="progress"
      className={cn(
        "block h-1.5 w-full appearance-none overflow-hidden rounded bg-[#e4ede8] [&::-webkit-progress-bar]:bg-[#e4ede8] [&::-webkit-progress-value]:bg-[#245c4c] [&::-moz-progress-bar]:bg-[#245c4c]",
        className,
      )}
      {...props}
    />
  )
}
