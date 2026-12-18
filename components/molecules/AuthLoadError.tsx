"use client"

import { Button } from "@/components/atoms/button"
import { cn } from "@/lib/utils"

export function AuthLoadError({
  message,
  className,
}: {
  message: string
  className?: string
}) {
  return (
    <div className={cn("grid items-center gap-3 text-sm", className)}>
      <p role="alert">{message}</p>
      <Button
        className="h-10"
        type="button"
        variant="outline"
        onClick={() => window.location.reload()}
      >
        Reload page
      </Button>
    </div>
  )
}
