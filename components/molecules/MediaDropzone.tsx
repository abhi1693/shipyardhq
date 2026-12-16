"use client"

import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { IMAGE_TYPES } from "@/lib/productWizard/images"
import { useRef, useState, type ReactNode } from "react"

export function MediaDropzone({
  label,
  children,
  multiple = false,
  disabled: unavailable = false,
  pending = false,
  onFiles,
  className,
  compact = false,
}: {
  label: string
  children: ReactNode
  multiple?: boolean
  disabled?: boolean
  pending?: boolean
  onFiles: (files: File[]) => void
  className?: string
  compact?: boolean
}) {
  const disabled = unavailable || pending
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Input
        ref={input}
        className="hidden"
        type="file"
        aria-label={label}
        accept={IMAGE_TYPES.join(",")}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          const files = Array.from(e.currentTarget.files ?? [])
          e.currentTarget.value = ""
          if (files.length) onFiles(files)
        }}
      />
      <Button
        type="button"
        variant="outline"
        size={compact ? "sm" : "auto"}
        aria-label={label}
        disabled={disabled}
        pending={pending}
        className={`${compact ? "px-2" : "flex-col gap-1.5 border-dashed whitespace-normal text-center text-[#245c4c]"} ${dragging ? "border-[#245c4c] bg-[#e1f1e8]" : "border-[#b8cec2] bg-[#f7faf8] hover:border-[#38816b] hover:bg-[#edf5f0]"} ${className ?? ""}`}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          const files = Array.from(event.dataTransfer.files)
          if (!disabled && files.length) onFiles(files)
        }}
      >
        <span className="pointer-events-none flex flex-col items-center gap-1 text-[13px] font-medium">
          {children}
        </span>
      </Button>
    </>
  )
}
