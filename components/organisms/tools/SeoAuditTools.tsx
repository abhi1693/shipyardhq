"use client"

import { Disclosure } from "@/components/atoms/disclosure"
import { useState } from "react"
import {
  AlertCircle,
  ChevronDown,
  LoaderCircle,
  ScanSearch,
} from "lucide-react"

import { Button } from "@/components/atoms/button"
import { SkeletonLine, SkeletonRegion } from "@/components/atoms/skeleton"
import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import {
  auditToMarkdown,
  type AuditFinding,
  type SeoAuditResult,
} from "@/lib/tools/seo-audit"
import { cn } from "@/lib/utils"

import {
  DownloadTextButton,
  resultCardSize,
  ToolField,
  ToolMetric,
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

function FindingRow({ finding }: { finding: AuditFinding }) {
  const tone =
    finding.tone === "pass"
      ? "border-emerald-200 bg-emerald-50/60"
      : finding.tone === "warning"
        ? "border-amber-200 bg-amber-50/60"
        : "border-red-200 bg-red-50/60"
  return (
    <Disclosure
      className={cn("group rounded-xl border", tone)}
      summaryClassName="flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm font-semibold text-slate-950 [&::-webkit-details-marker]:hidden"
      showIndicator={false}
      summary={
        <>
          <span
            className={cn(
              "size-2.5 shrink-0 rounded-full",
              finding.tone === "pass"
                ? "bg-emerald-500"
                : finding.tone === "warning"
                  ? "bg-amber-500"
                  : "bg-red-500",
            )}
          />
          <span className="flex-1">{finding.label}</span>
          <span className="text-xs uppercase text-slate-500">
            {finding.tone}
          </span>
          <ChevronDown
            className="size-4 transition-transform group-open:rotate-180"
            aria-hidden
          />
        </>
      }
    >
      <div className="border-t border-current/10 px-4 py-3 text-sm leading-6 text-slate-700">
        <p>{finding.evidence}</p>
        {finding.tone !== "pass" && finding.recommendation ? (
          <p className="mt-2">
            <strong>Recommended:</strong> {finding.recommendation}
          </p>
        ) : null}
      </div>
    </Disclosure>
  )
}

function AuditReport({
  audit,
  collapseFindings = false,
}: {
  audit: SeoAuditResult
  collapseFindings?: boolean
}) {
  const errors = audit.findings.filter((item) => item.tone === "error")
  const warnings = audit.findings.filter((item) => item.tone === "warning")
  const passes = audit.findings.filter((item) => item.tone === "pass")
  return (
    <div className={cn("space-y-5", resultCardSize.summary)}>
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-base font-semibold [overflow-wrap:anywhere] text-slate-950">
            {audit.title || audit.finalUrl}
          </p>
          <p className="mt-1 text-sm [overflow-wrap:anywhere] text-slate-500">
            {audit.finalUrl}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ToolStatusBadge tone={scoreTone(audit.score)}>
            {audit.score}/100
          </ToolStatusBadge>
          <DownloadTextButton
            content={auditToMarkdown(audit)}
            filename="seo-audit.md"
            label="Export"
          />
        </div>
      </div>
      <div className="tool-metrics">
        <ToolMetric label="Critical" value={errors.length} />
        <ToolMetric label="Warnings" value={warnings.length} />
        <ToolMetric label="Passed" value={passes.length} />
        <ToolMetric label="Response" value={`${audit.responseTimeMs} ms`} />
      </div>
      <div className="space-y-3">
        {[
          {
            label: "Issues to review",
            findings: [...errors, ...warnings],
            open: !collapseFindings,
          },
          { label: "Passed checks", findings: passes, open: false },
        ]
          .filter((group) => group.findings.length)
          .map((group) => (
            <Disclosure
              key={group.label}
              open={group.open}
              className="tool-disclosure"
              summary={
                <>
                  {group.label} ({group.findings.length})
                </>
              }
            >
              <div className="mt-3 space-y-2">
                {group.findings.map((finding) => (
                  <FindingRow key={finding.id} finding={finding} />
                ))}
              </div>
            </Disclosure>
          ))}
      </div>
    </div>
  )
}

function useAuditScan() {
  const [results, setResults] = useState<NonNullable<ScanResponse["results"]>>(
    [],
  )
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  async function scan(urls: string[], includeSiteFiles = false) {
    setLoading(true)
    setError("")
    setResults([])
    try {
      const response = await fetch("/api/tools/seo-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls, includeSiteFiles }),
      })
      const data = (await response.json()) as ScanResponse
      if (!response.ok) throw new Error(data.error || "The scan failed.")
      setResults(data.results ?? [])
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The scan failed.")
    } finally {
      setLoading(false)
    }
  }
  return { results, error, loading, scan }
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

export function SeoAuditTool() {
  const [url, setUrl] = useState("")
  const { results, error, loading, scan } = useAuditScan()
  const result = results[0]
  return (
    <div className="space-y-6">
      <ToolInputPanel>
        <form
          id="audit-form"
          onSubmit={(event) => {
            event.preventDefault()
            void scan([url], true)
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <ToolField htmlFor="audit-url" label="Page URL" className="flex-1">
            <Input
              id="audit-url"
              readOnly={loading}
              type="text"
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com/page"
              className="h-11 flex-1 border-slate-300 bg-white"
              required
            />
          </ToolField>
          <Button
            type="submit"
            pending={loading}
            disabled={!url.trim()}
            className="h-11 bg-[#285e4e] text-white hover:bg-[#204939]"
          >
            {loading ? (
              <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
            ) : (
              <ScanSearch aria-hidden />
            )}
            Run audit
          </Button>
        </form>
      </ToolInputPanel>
      {loading ? (
        <AuditSkeleton />
      ) : error || result?.error ? (
        <ToolRetry
          form="audit-form"
          layout="summary"
          disabled={!url.trim()}
          message={error || result?.error || "The scan failed."}
        />
      ) : result?.audit ? (
        <AuditReport audit={result.audit} />
      ) : null}
    </div>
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
                <AuditReport audit={result.audit} collapseFindings />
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
