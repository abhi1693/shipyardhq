"use client"

import { useState } from "react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select"

type Option = { value: string; label: string }

export function InlineSelect({
  value,
  name,
  defaultValue,
  disabled,
  onValueChange,
  options,
  triggerClassName,
  placeholder,
  testId,
  dropdownTestId,
  ariaLabel,
  ariaLabelledBy,
}: {
  disabled?: boolean
  name?: string
  options: Option[]
  triggerClassName?: string
  placeholder?: string
  testId?: string
  dropdownTestId?: string
  ariaLabel?: string
  ariaLabelledBy?: string
} & (
  | {
      value: string
      onValueChange: (value: string) => void
      defaultValue?: never
    }
  | { defaultValue: string; value?: never; onValueChange?: never }
)) {
  const [selection, setSelection] = useState(defaultValue)
  const selected = value ?? selection
  return (
    <Select
      name={name}
      disabled={disabled}
      value={selected}
      onValueChange={onValueChange ?? setSelection}
    >
      <SelectTrigger
        className={triggerClassName ?? "h-8 w-[200px]"}
        data-testid={testId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
      >
        <SelectValue placeholder={placeholder}>
          {options.find((option) => option.value === selected)?.label}
        </SelectValue>
      </SelectTrigger>
      <SelectContent data-testid={dropdownTestId}>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export default InlineSelect
