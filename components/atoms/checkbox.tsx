"use client"

import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function Checkbox({
  className,
  role,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      role={role ?? "checkbox"}
      data-slot="checkbox"
      className={cn(
        "peer border-input dark:bg-input/30 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary data-[state=checked]:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 rounded-[4px] border shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        role === "switch" && "relative h-5 w-9 rounded-full bg-slate-200",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        forceMount={role === "switch" ? true : undefined}
        data-slot="checkbox-indicator"
        className={
          role === "switch"
            ? "absolute top-0.5 left-0.5 size-3.5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-4"
            : "flex items-center justify-center text-current transition-none"
        }
      >
        {role !== "switch" && <CheckIcon className="size-3.5" />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
