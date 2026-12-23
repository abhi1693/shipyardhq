"use client"

import { AuditExample, AuditScope } from "./AuditIntro"
import { ComparisonReport, ComparisonSkeleton } from "./ComparisonReport"
export { ComparisonSkeleton } from "./ComparisonReport"
import { BulkAuditReport } from "./BulkAuditReport"
import { parseBatch, type ScanResult } from "@/lib/tools/bulk-seo-audit"
import { SeoAuditReport, auditSummary } from "./SeoAuditReport"
import { useRef, useState } from "react"
import { AlertCircle, LoaderCircle, ScanSearch } from "lucide-react"

import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import { type SeoAuditResult } from "@/lib/tools/seo-audit"

import { ToolRetry } from "./ToolWorkspaceUi"

import { AuditSkeleton } from "./ToolResultSkeleton"

type ScanResponse = {
  results?: ScanResult[]
  error?: string
}

function useAuditScan() {
  const [results, setResults] = useState<NonNullable<ScanResponse["results"]>>(
    [],
  )
  const [error, setError] = useState("")
  const [retryable, setRetryable] = useState(false)
  const [loading, setLoading] = useState(false)
  function clear() {
    setResults([])
    setError("")
  }
  async function scan(
    urls: string[],
    {
      includeSiteFiles = false,
      bulk,
      retryFailed = false,
    }: {
      includeSiteFiles?: boolean
      bulk?: boolean
      retryFailed?: boolean
    } = {},
  ) {
    setLoading(true)
    setRetryable(false)
    setError("")
    if (!retryFailed) setResults([])
    try {
      const response = await fetch("/api/tools/seo-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls, includeSiteFiles, bulk }),
      })
      setRetryable(response.status >= 500)
      const data = (await response.json().catch(() => ({}))) as ScanResponse
      if (!response.ok) throw new Error(data.error || "The scan failed.")
      if (!data.results?.length)
        throw new Error("No results returned. Try again.")
      const incoming = data.results
      setResults((previous) =>
        retryFailed
          ? previous.map(
              (old) => incoming.find((item) => item.url === old.url) ?? old,
            )
          : incoming,
      )
    } catch (caught) {
      if (caught instanceof TypeError) {
        setRetryable(true)
        setError(
          "Could not reach the scanner. Check your connection and try again.",
        )
      } else
        setError(caught instanceof Error ? caught.message : "The scan failed.")
    } finally {
      setLoading(false)
    }
  }
  return { results, error, loading, scan, retryable, clear }
}

function ScanError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {message}
    </div>
  )
}

function validPageUrl(value: string) {
  try {
    const page = new URL(
      /^[a-z][a-z\d+.-]*:/i.test(value) ? value : "https://" + value,
    )
    return (
      ["https:", "http:"].includes(page.protocol) &&
      !page.username &&
      !page.password &&
      (page.hostname.includes(".") || page.hostname.startsWith("["))
    )
  } catch {
    return false
  }
}

export function SeoAuditTool() {
  const [url, setUrl] = useState("")
  const [previous, setPrevious] = useState<SeoAuditResult>()
  const [submitted, setSubmitted] = useState("")
  const [invalid, setInvalid] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const { results, error, loading, scan, retryable } = useAuditScan()
  const current = submitted === url.trim()
  const audit = current ? results[0]?.audit : undefined
  const failure = current ? error || results[0]?.error : undefined
  const message = invalid
    ? "Enter a public page URL, for example https://example.com/pricing."
    : retryable
      ? undefined
      : failure
  return (
    <>
      <form
        className="audit-form"
        id="audit-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (loading) return
          if (!validPageUrl(url.trim())) {
            setInvalid(true)
            input.current?.focus()
            return
          }
          if (audit || !current) setPrevious(audit)
          setSubmitted(url.trim())
          void scan([url.trim()], { includeSiteFiles: true })
        }}
      >
        <label htmlFor="audit-url">Page URL</label>
        <div>
          <Input
            ref={input}
            id="audit-url"
            autoComplete="off"
            type="text"
            inputMode="url"
            maxLength={2048}
            readOnly={loading}
            autoCapitalize="none"
            spellCheck={false}
            value={url}
            onChange={(event) => {
              setUrl(event.target.value)
              setInvalid(false)
            }}
            aria-invalid={invalid}
            aria-describedby={message ? "audit-error" : "audit-scope"}
            placeholder="https://example.com/pricing"
            className="h-12 min-w-0 bg-white"
          />
          <Button type="submit" pending={loading} className="h-12 px-6">
            {loading ? (
              <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
            ) : (
              <ScanSearch aria-hidden />
            )}
            {loading ? "Scanning…" : audit ? "Run again" : "Run audit"}
          </Button>
        </div>
        {message && (
          <p role="alert" id="audit-error">
            {message}
          </p>
        )}
        <AuditScope />
      </form>
      <p aria-live="polite" className="sr-only">
        {audit ? "Scan complete. " + auditSummary(audit) : ""}
      </p>
      {loading ? (
        <AuditSkeleton />
      ) : failure && retryable ? (
        <ToolRetry form="audit-form" layout="summary" message={failure} />
      ) : audit ? (
        <SeoAuditReport audit={audit} previous={previous} />
      ) : (
        !message && <AuditExample />
      )}
    </>
  )
}

export function BulkSeoAuditTool() {
  return <MultiPageAudit comparison={false} />
}
export function SeoComparisonTool() {
  return <MultiPageAudit comparison />
}

function MultiPageAudit({ comparison }: { comparison: boolean }) {
  const limit = comparison ? 5 : 10
  const form = comparison ? "compare-form" : "bulk-form"
  const input = comparison ? "compare-urls" : "bulk-audit-urls"
  const Report = comparison ? ComparisonReport : BulkAuditReport
  const Pending = comparison ? ComparisonSkeleton : AuditSkeleton
  const [raw, setRaw] = useState("")
  const { urls, invalid, duplicates } = parseBatch(raw)
  const { results, error, loading, scan, clear } = useAuditScan()
  const excess = urls.length - limit
  const blocked = excess > 0 || urls.length < (comparison ? 2 : 1)
  const count = urls.length
  let action = `${comparison ? "Compare" : "Audit"} ${count}${invalid.length ? " valid" : ""} ${count === 1 ? "page" : "pages"}`
  if (blocked) action = comparison ? "Compare pages" : "Run bulk audit"
  if (results.length) action = "Run again"
  if (loading) action = results.length ? "Retrying…" : "Scanning…"
  return (
    <>
      <form
        id={form}
        className="audit-form bulk-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!loading && !blocked) void scan(urls, { bulk: true })
        }}
      >
        <label htmlFor={input}>
          Page URLs{" "}
          <span>
            {urls.length}/{limit} unique
          </span>
        </label>
        <Textarea
          id={input}
          aria-describedby="batch-help batch-validation"
          aria-invalid={!!invalid.length || excess > 0}
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="none"
          readOnly={loading}
          rows={4}
          className="mt-2 min-h-28 max-h-72 bg-white leading-6"
          placeholder={"https://example.com/\nhttps://example.com/pricing"}
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value)
            clear()
          }}
        />
        <p id="batch-help">
          {comparison
            ? "Enter 2–5 public URLs, one per line. The first valid URL is your reference."
            : "One public URL per line. Each page gets 28 checks."}
        </p>
        <section id="batch-validation" aria-live="polite">
          {!!duplicates.length && (
            <p>
              Duplicates skipped on {duplicates.length === 1 ? "line" : "lines"}{" "}
              {duplicates.join(", ")}.
            </p>
          )}
          {!!invalid.length && (
            <p className="bulk-error">
              Check {invalid.length === 1 ? "line" : "lines"}{" "}
              {invalid.join(", ")}. Only valid HTTP or HTTPS URLs will be
              scanned.
            </p>
          )}
          {excess > 0 && (
            <p className="bulk-error">
              Remove {excess} {excess === 1 ? "URL" : "URLs"} to scan up to{" "}
              {limit}
              unique pages.
            </p>
          )}
        </section>
        <Button
          type="submit"
          disabled={blocked || loading}
          className="mt-4 h-11 max-sm:w-full"
        >
          {loading ? (
            <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
          ) : (
            <ScanSearch aria-hidden />
          )}
          {action}
        </Button>
      </form>
      {error &&
        (!results.length ? (
          <ToolRetry form={form} message={error} />
        ) : (
          <ScanError message={error} />
        ))}
      {loading && !results.length && <Pending pages={urls.length} />}
      {!!results.length && (
        <Report
          results={results}
          loading={loading}
          retry={(subset) =>
            void scan(subset, { bulk: true, retryFailed: true })
          }
        />
      )}
    </>
  )
}
