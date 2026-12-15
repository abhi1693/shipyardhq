"use client"

import { Input } from "@/components/atoms/input"
import { IMAGE_TYPES } from "@/lib/productWizard/images"
import { useState, type ReactNode } from "react"

export function MediaDropzone({
  label,
  children,
  multiple = false,
  disabled,
  onFiles,
  className,
}: {
  label: string
  children: ReactNode
  multiple?: boolean
  disabled: boolean
  onFiles: (files: File[]) => void
  className: string
}) {
  const [dragging, setDragging] = useState(false)
  return (
    <label
      className={`relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border border-dashed text-center transition-colors focus-within:ring-2 focus-within:ring-[#38816b] ${dragging ? "border-[#245c4c]! bg-[#e1f1e8]!" : "border-[#b8cec2]! bg-[#f7faf8]! hover:border-[#38816b]! hover:bg-[#edf5f0]!"} ${disabled ? "cursor-default opacity-70" : ""} ${className}`}
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        if (!disabled && e.dataTransfer.files.length)
          onFiles(Array.from(e.dataTransfer.files))
      }}
    >
      <Input
        className="sr-only"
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
      <span className="pointer-events-none flex flex-col items-center gap-1 text-[13px] font-medium text-[#245c4c]">
        {children}
      </span>
    </label>
  )
}
