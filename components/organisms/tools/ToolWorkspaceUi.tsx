"use client"

import type { ReactNode } from "react"
import { AlertCircle, Download } from "lucide-react"

import { Button } from "@/components/atoms/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/atoms/card"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/atoms/select"
import CopyButton from "@/components/molecules/CopyButton"
import { cn } from "@/lib/utils"

type StatusTone = "good" | "warning" | "neutral" | "danger"

const statusStyles: Record<StatusTone, string> = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  neutral: "border-slate-200 bg-slate-50 text-slate-700",
  danger: "border-red-200 bg-red-50 text-red-800",
}

export function ToolWorkspaceGrid({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-5",
        className,
      )}
    >
      {children}
    </div>
  )
}

const panelClassName =
  "min-w-0 gap-0 overflow-hidden rounded-2xl border-[#d3dfd9] bg-white py-0 shadow-none"

export function ToolInputPanel({
  children,
  action,
}: {
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <Card className={panelClassName} data-tool-input>
      <CardContent className="p-5 sm:p-6">
        {children}
        {action && (
          <div className="mt-4 flex flex-wrap items-center gap-2">{action}</div>
        )}
      </CardContent>
    </Card>
  )
}

export function ToolPanel({
  id,
  title,
  description,
  action,
  children,
  className,
}: {
  id: string
  title: string
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  const headingId = `${id}-heading`

  return (
    <Card className={cn(panelClassName, className)}>
      <CardHeader className="gap-2 border-b border-[#d3dfd9] bg-[#f3f7f4] p-5 sm:p-6">
        <div className="tool-panel-top">
          <div className="min-w-0 space-y-1.5">
            <CardTitle className="text-lg leading-snug">
              <h3 id={headingId} className="text-balance">
                {title}
              </h3>
            </CardTitle>
            {description ? (
              <CardDescription className="max-w-prose text-pretty leading-6">
                {description}
              </CardDescription>
            ) : null}
          </div>
          {action ? <div className="tool-panel-actions">{action}</div> : null}
        </div>
      </CardHeader>
      <CardContent
        role="region"
        aria-labelledby={headingId}
        className="p-5 sm:p-6"
      >
        {children}
      </CardContent>
    </Card>
  )
}

export function ToolSelect({
  id,
  label,
  value,
  options,
  onValueChange,
  disabled,
  className,
}: {
  id?: string
  label?: string
  value: string
  options: readonly (readonly [value: string, label: string])[]
  onValueChange: (value: string) => void
  disabled?: boolean
  className?: string
}) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger
        id={id}
        aria-label={label}
        className={cn("w-full", className)}
      >
        <SelectValue>{options.find(([key]) => key === value)?.[1]}</SelectValue>
      </SelectTrigger>
      <SelectContent className="tool-select-menu">
        {options.map(([key, text]) => (
          <SelectItem key={key} value={key}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function ToolField({
  htmlFor,
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  htmlFor: string
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    // Selects can drop their hidden form control on hydration. A grid gap
    // depends only on visible rows, so that change never adds a trailing margin.
    <div
      className={cn(
        "grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2",
        className,
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <label htmlFor={htmlFor} className="text-sm font-medium text-slate-900">
          {label}
          {required ? (
            <>
              <span className="ml-1 text-red-600" aria-hidden="true">
                *
              </span>
              <span className="sr-only"> (required)</span>
            </>
          ) : null}
        </label>
        {hint ? <span className="text-xs text-slate-500">{hint}</span> : null}
      </div>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-pretty text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function ToolStatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode
  tone?: StatusTone
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        statusStyles[tone],
      )}
    >
      {children}
    </span>
  )
}

export function ToolMetric({
  label,
  value,
  detail,
}: {
  label: string
  value: ReactNode
  detail?: ReactNode
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-medium text-slate-600">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-950 tabular-nums">
        {value}
      </p>
      {detail ? (
        <p className="mt-1 text-pretty text-xs leading-4 text-slate-500">
          {detail}
        </p>
      ) : null}
    </div>
  )
}

export function CopyTextButton({
  text,
  label = "Copy",
  disabled,
}: {
  text: string
  label?: string
  disabled?: boolean
}) {
  return <CopyButton text={text} label={label} disabled={disabled || !text} />
}

export function DownloadTextButton({
  content,
  filename,
  label = "Download",
  mimeType = "text/plain;charset=utf-8",
  disabled,
}: {
  content: string
  filename: string
  label?: string
  mimeType?: string
  disabled?: boolean
}) {
  function download() {
    if (!content || disabled) return

    const blob = new Blob([content], { type: mimeType })
    const href = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = href
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(href)
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={download}
      disabled={disabled || !content}
    >
      <Download aria-hidden="true" />
      {label}
    </Button>
  )
}

// Keep compact results and long reports stable through retries.
export const resultCardSize = {
  source: "min-h-[17rem] sm:min-h-60",
  summary: "min-h-96 sm:min-h-64",
  report: "min-h-48 sm:min-h-72",
}

export function ToolRetry({
  form,
  message,
  disabled,
  layout = "report",
}: {
  form: string
  message: string
  disabled?: boolean
  layout?: keyof typeof resultCardSize
}) {
  return (
    <Card
      className={cn(
        "items-center gap-4 p-5 text-center shadow-none sm:justify-center",
        resultCardSize[layout],
      )}
    >
      <div role="alert" className="space-y-2">
        <p className="flex items-center justify-center gap-2 font-semibold sm:flex-col sm:gap-4">
          <AlertCircle
            className="size-5 shrink-0 text-amber-700 sm:size-8"
            aria-hidden
          />
          Couldn’t load the results
        </p>
        <p className="max-w-prose wrap-anywhere text-sm text-slate-600">
          {message}
        </p>
      </div>
      <Button variant="outline" type="submit" form={form} disabled={disabled}>
        Try again
      </Button>
    </Card>
  )
}

export function ToolEmptyState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
      <p className="text-sm font-medium text-slate-900">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-pretty text-sm leading-5 text-slate-600">
        {description}
      </p>
    </div>
  )
}

export function CopyableCode({
  code,
  label,
  showHeader = true,
}: {
  code: string
  label: string
  showHeader?: boolean
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      {showHeader ? (
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2">
          <span className="font-mono text-xs text-slate-300">{label}</span>
          <CopyTextButton text={code} label={`Copy ${label}`} />
        </div>
      ) : null}
      <pre
        tabIndex={0}
        aria-label={`${label} code`}
        className="max-h-80 max-w-full overflow-auto whitespace-pre-wrap break-words p-4 font-mono text-[0.875rem] leading-6 text-slate-100 [overflow-wrap:anywhere] sm:p-5"
      >
        <code>{code}</code>
      </pre>
    </div>
  )
}
