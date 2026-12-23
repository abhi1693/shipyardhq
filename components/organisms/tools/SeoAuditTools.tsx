"use client"

import { AuditExample, AuditScope } from "./AuditIntro"
import { SeoAuditReport, BulkAuditReport, auditSummary } from "./SeoAuditReport"
import { useRef, useState } from "react"
import { AlertCircle, LoaderCircle, ScanSearch } from "lucide-react"

import { Button } from "@/components/atoms/button"
import { SkeletonLine, SkeletonRegion } from "@/components/atoms/skeleton"
import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import { type SeoAuditResult } from "@/lib/tools/seo-audit"

import {
  resultCardSize,
  ToolField,
  ToolInputPanel,
  ToolRetry,
  ToolPanel,
  ToolStatusBadge,
} from "./ToolWorkspaceUi"

import { AuditSkeleton } from "./ToolResultSkeleton"

type ScanResponse = {
  results?: Array<{ url: string; audit?: SeoAuditResult; error?: string }>
  error?: string
}

function scoreTone(score: number): "good" | "warning" | "danger" {
  return score >= 85 ? "good" : score >= 65 ? "warning" : "danger"
}

function useAuditScan() {
  const [results, setResults] = useState<NonNullable<ScanResponse["results"]>>(
    [],
  )
  const [error, setError] = useState("")
  const [retryable, setRetryable] = useState(false)
  const [loading, setLoading] = useState(false)
  async function scan(urls: string[], includeSiteFiles = false) {
    setLoading(true)
    setRetryable(false)
    setError("")
    setResults([])
    try {
      const response = await fetch("/api/tools/seo-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls, includeSiteFiles }),
      })
      setRetryable(response.status >= 500)
      const data = (await response.json().catch(() => ({}))) as ScanResponse
      if (!response.ok) throw new Error(data.error || "The scan failed.")
      if (!data.results?.length)
        throw new Error("No results returned. Try again.")
      setResults(data.results)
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
  return { results, error, loading, scan, retryable }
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
          void scan([url.trim()], true)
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

function parseUrls(value: string, max: number) {
  return [
    ...new Set(
      value
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ].slice(0, max)
}

export function BulkSeoAuditTool() {
  const [raw, setRaw] = useState("")
  const urls = parseUrls(raw, 10)
  const { results, error, loading, scan } = useAuditScan()
  return (
    <div className="tool-report-workspace space-y-6">
      <ToolInputPanel>
        <form
          id="bulk-form"
          onSubmit={(event) => {
            event.preventDefault()
            void scan(urls)
          }}
          className="space-y-4"
        >
          <ToolField
            htmlFor="bulk-audit-urls"
            label="Page URLs"
            hint={`One per line · ${urls.length}/10 unique`}
          >
            <Textarea
              id="bulk-audit-urls"
              readOnly={loading}
              placeholder={"https://example.com/\nhttps://example.com/product"}
              value={raw}
              onChange={(event) => setRaw(event.target.value)}
              className="min-h-48 border-slate-300 bg-white font-mono text-xs leading-6"
            />
          </ToolField>
          <Button
            type="submit"
            pending={loading}
            disabled={!urls.length}
            className="bg-[#285e4e] text-white hover:bg-[#204939]"
          >
            {loading ? (
              <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
            ) : (
              <ScanSearch aria-hidden />
            )}
            Audit {urls.length} {urls.length === 1 ? "page" : "pages"}
          </Button>
        </form>
      </ToolInputPanel>
      {error && (
        <ToolRetry form="bulk-form" disabled={!urls.length} message={error} />
      )}
      {loading && <AuditSkeleton pages={urls.length} />}
      {results.length ? (
        <div className="space-y-5">
          {results.map((result) => (
            <article key={result.url} className="tool-bulk-report">
              {result.audit ? (
                <BulkAuditReport audit={result.audit} />
              ) : (
                <ScanError
                  message={`${result.url} · ${result.error || "The page could not be scanned."}`}
                />
              )}
            </article>
          ))}
        </div>
      ) : null}
    </div>
  )
}

const comparisonMetrics: [
  string,
  (audit: SeoAuditResult) => number | string,
][] = [
  [
    "Critical issues",
    (audit) => audit.findings.filter((f) => f.tone === "error").length,
  ],
  [
    "Warnings",
    (audit) => audit.findings.filter((f) => f.tone === "warning").length,
  ],
  [
    "Robots meta tag",
    (audit) =>
      audit.findings.some((f) => f.id === "indexing" && f.tone === "error")
        ? "Excludes page"
        : "No exclusion found",
  ],
  ["Words", (audit) => audit.words],
  ["Headings", (audit) => audit.headings],
  ["Links", (audit) => audit.links.total],
  ["Images", (audit) => audit.images.total],
  ["Response time", (audit) => `${audit.responseTimeMs.toLocaleString()} ms`],
]

function ComparisonTable({
  audits,
}: {
  audits: (SeoAuditResult | undefined)[]
}) {
  return (
    <ToolPanel
      id="comparison-table"
      title="Page comparison"
      description="Start with each page’s audit score and issues. Use the counts below to compare what the pages contain."
    >
      <div className="tool-comparison">
        {audits.map((audit, index) => (
          <article
            key={audit?.requestedUrl ?? index}
            className="tool-comparison-page"
          >
            <header>
              <h4>
                {audit ? (
                  audit.title || new URL(audit.finalUrl).hostname
                ) : (
                  <SkeletonLine className="w-2/3" />
                )}
              </h4>
              <p>{audit?.finalUrl ?? <SkeletonLine className="w-5/6" />}</p>
            </header>
            <dl className="tool-score-line">
              <dt>Audit score</dt>
              <dd>
                <ToolStatusBadge tone={audit && scoreTone(audit.score)}>
                  {audit ? (
                    `${audit.score} / 100`
                  ) : (
                    <SkeletonLine className="w-14" />
                  )}
                </ToolStatusBadge>
              </dd>
            </dl>
            <dl className="tool-comparison-metrics">
              {comparisonMetrics.map(([label, read]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    {audit ? (
                      read(audit).toLocaleString()
                    ) : (
                      <SkeletonLine className="w-8" />
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
    </ToolPanel>
  )
}

export function ComparisonSkeleton({ pages }: { pages: number }) {
  return (
    <SkeletonRegion label="Comparing pages" className={resultCardSize.report}>
      <ComparisonTable audits={Array.from<undefined>({ length: pages })} />
    </SkeletonRegion>
  )
}

export function SeoComparisonTool() {
  const [raw, setRaw] = useState("")
  const urls = parseUrls(raw, 5)
  const { results, error, loading, scan } = useAuditScan()
  const audits = results.flatMap((result) =>
    result.audit ? [result.audit] : [],
  )
  return (
    <div className="tool-report-workspace space-y-6">
      <ToolInputPanel>
        <form
          id="compare-form"
          onSubmit={(event) => {
            event.preventDefault()
            void scan(urls)
          }}
          className="space-y-4"
        >
          <ToolField
            htmlFor="compare-urls"
            label="Page URLs"
            hint={`2–5 URLs, one per line · ${urls.length} unique`}
          >
            <Textarea
              id="compare-urls"
              readOnly={loading}
              placeholder={
                "https://example.com/first\nhttps://example.com/second"
              }
              value={raw}
              onChange={(event) => setRaw(event.target.value)}
              className="min-h-40 border-slate-300 bg-white font-mono text-xs leading-6"
            />
          </ToolField>
          <Button
            type="submit"
            pending={loading}
            disabled={urls.length < 2}
            className="bg-[#285e4e] text-white hover:bg-[#204939]"
          >
            {loading ? (
              <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
            ) : (
              <ScanSearch aria-hidden />
            )}
            Compare pages
          </Button>
        </form>
      </ToolInputPanel>
      {error && (
        <ToolRetry
          form="compare-form"
          disabled={urls.length < 2}
          message={error}
        />
      )}
      {loading && <ComparisonSkeleton pages={urls.length} />}
      {audits.length > 0 && <ComparisonTable audits={audits} />}
      {results
        .filter((result) => result.error)
        .map((result) => (
          <ScanError
            key={result.url}
            message={`${result.url}: ${result.error}`}
          />
        ))}
    </div>
  )
}
