"use client"

import { type ReactNode, useEffect, useState } from "react"
import { Check } from "lucide-react"
import { toast } from "sonner"
import { Button, ButtonLabel } from "@/components/atoms/button"

export default function CopyButton({
  text,
  label = "Copy",
  size = "xs",
  variant = "outline",
  resolveAbsolute = false,
  disabled = false,
  children,
  className,
  "aria-label": ariaLabel,
  onCopyFailure,
}: {
  text: string
  label?: string
  size?: "xs" | "sm" | "default" | "auto"
  variant?: "outline" | "secondary" | "default" | "ghost"
  resolveAbsolute?: boolean
  disabled?: boolean
  children?: ReactNode
  className?: string
  "aria-label"?: string
  onCopyFailure?: () => void
}) {
  const [status, setStatus] = useState<"idle" | "pending" | "copied">("idle")
  useEffect(() => {
    if (status !== "copied") return
    const timer = window.setTimeout(() => setStatus("idle"), 1200)
    return () => window.clearTimeout(timer)
  }, [status])

  async function copy() {
    if (disabled || status === "pending") return
    setStatus("pending")
    try {
      await navigator.clipboard.writeText(
        resolveAbsolute && text.startsWith("/")
          ? window.location.origin + text
          : text,
      )
      setStatus("copied")
      toast.success("Copied to clipboard")
    } catch {
      setStatus("idle")
      onCopyFailure?.()
      toast.error(
        onCopyFailure
          ? "Copy the selected text manually."
          : "Copy failed. Check clipboard permissions and try again.",
      )
    }
  }

  return (
    <Button
      type="button"
      size={size === "xs" ? "sm" : size}
      variant={variant}
      className={className}
      disabled={disabled}
      pending={status === "pending"}
      aria-label={ariaLabel}
      onClick={copy}
    >
      <ButtonLabel
        active={status === "copied"}
        alternate={ariaLabel ? <Check size={16} /> : "Copied"}
      >
        {children ?? label}
      </ButtonLabel>
    </Button>
  )
}
