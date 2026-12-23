import { useState, useEffect, useRef } from "react"
import { CircleAlert, TriangleAlert } from "lucide-react"
import CopyButton from "@/components/molecules/CopyButton"
import { Textarea } from "@/components/atoms/textarea"
import Link from "next/link"
import { Disclosure } from "@/components/atoms/disclosure"
import { toolPath } from "@/lib/routes"
import type { FreeToolSlug } from "@/lib/tools/types"
import {
  auditToMarkdown,
  auditLabels,
  groupedFindings,
  type AuditFinding,
  type SeoAuditResult,
} from "@/lib/tools/seo-audit"
import { DownloadTextButton } from "./ToolWorkspaceUi"

const nextTools: Record<string, [FreeToolSlug, string]> = {
  title: ["serp-preview-meta-tag-generator", "Preview a new title"],
  description: ["serp-preview-meta-tag-generator", "Draft a description"],
  canonical: ["meta-tag-generator", "Generate meta tags"],
  "open-graph": [
    "open-graph-social-preview-generator",
    "Preview the shared link",
  ],
  twitter: ["open-graph-social-preview-generator", "Preview the shared link"],
  "robots-sitemap": ["xml-sitemap-generator", "Build a sitemap"],
  "html-size": ["core-web-vitals-checker", "Check page speed"],
  "response-time": ["core-web-vitals-checker", "Check page speed"],
  "image-alt": [
    "product-screenshot-alt-text-generator",
    "Write screenshot alt text",
  ],
}

function MetadataDraft({
  original,
  title,
}: {
  original: string
  title: boolean
}) {
  const [draft, setDraft] = useState(original)
  const label = title ? "title" : "description"
  const min = title ? 30 : 120
  const max = title ? 60 : 160
  const length = draft.trim().length
  const over = length - max
  return (
    <>
      <div className="audit-draft">
        <label>
          <span>Draft {label}</span>
          <Textarea
            rows={title ? 2 : 4}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <div>
          <span data-tone={length >= min && over <= 0 ? "pass" : "warning"}>
            {length} {length === 1 ? "character" : "characters"}
          </span>
          <button
            type="button"
            className="tools-text-link"
            disabled={draft === original}
            onClick={() => setDraft(original)}
          >
            Reset
          </button>
          <CopyButton
            text={draft.trim()}
            label={"Copy " + label}
            disabled={!length}
          />
        </div>
      </div>
      <div className="audit-advice">
        <strong>
          {!length
            ? "Add a " + label
            : over > 0
              ? "Trim about " +
                over +
                (over === 1 ? " character" : " characters")
              : length < min
                ? "Review the wording"
                : "Within the suggested range"}
        </strong>
        <p>
          {title
            ? "Lead with the page topic. Aim for 30–60 characters."
            : "Put the main benefit first. Aim for 120–160 characters so the key message fits in a short preview."}
        </p>
        <p>Copy the draft to your site and scan again to check the change.</p>
      </div>
    </>
  )
}

function Finding({
  finding,
  audit,
}: {
  finding: AuditFinding
  audit?: SeoAuditResult
}) {
  const { tone, label, evidence, recommendation, id } = finding
  const field = id.replace(/-length$/, "")
  const editable = audit && (field === "title" || field === "description")
  const next = nextTools[field]
  const issue = tone === "error" || tone === "warning"
  const heading = (
    <>
      <span>{label}</span>
      <small data-tone={tone}>
        {tone === "error" ? (
          <CircleAlert size={15} aria-hidden />
        ) : tone === "warning" ? (
          <TriangleAlert size={15} aria-hidden />
        ) : null}
        {auditLabels[tone]}
      </small>
    </>
  )
  const measurement = audit && issue && finding.measurement
  const body = (
    <div className={audit ? "audit-finding-body" : undefined}>
      {issue && editable ? (
        <MetadataDraft original={audit[field]} title={field === "title"} />
      ) : (
        <>
          {measurement ? (
            <div className="audit-measure">
              <div>
                <span>
                  Suggested max <b>{measurement.target}</b>
                </span>
                <span>
                  {id === "html-size" ? "Uncompressed" : "Measured"}{" "}
                  <b>{measurement.actual}</b>
                </span>
              </div>
              <div
                className="audit-bar"
                aria-hidden="true"
                data-severity={tone}
              >
                <span style={{ width: measurement.ratio * 100 + "%" }} />
              </div>
            </div>
          ) : (
            <div>
              {audit && !issue && <strong>What we found</strong>}
              <p>{evidence}</p>
            </div>
          )}
          {issue && recommendation && (
            <div className="audit-advice">
              <strong>How to fix it</strong>
              <p>{recommendation}</p>
              {next && (
                <Link
                  className="tools-text-link"
                  href={toolPath(next[0])}
                  prefetch={false}
                >
                  {next[1]}
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
  return audit ? (
    <article className="audit-finding">
      <h4>{heading}</h4>
      {body}
    </article>
  ) : (
    <Disclosure className="audit-finding" summary={heading}>
      {body}
    </Disclosure>
  )
}

export function auditSummary(audit: SeoAuditResult) {
  const errors = audit.findings.filter((f) => f.tone === "error")
  if (errors.some((f) => f.id === "indexing"))
    return "This page asks search engines to exclude it"
  if (errors.length)
    return errors.length === 1
      ? "1 critical issue"
      : errors.length + " critical issues"
  return audit.findings.some((f) => f.tone === "warning")
    ? "No critical issues. Review the warnings."
    : "No issues detected in these checks"
}

function ScanChanges({
  before,
  after,
}: {
  before: SeoAuditResult
  after: SeoAuditResult
}) {
  const old = new Map(before.findings.map((f) => [f.id, f.tone]))
  const changes = after.findings.filter(
    (f) => old.has(f.id) && old.get(f.id) !== f.tone,
  )
  return (
    <div className="audit-changes">
      <p>
        Previous score {before.score}/100.{" "}
        {changes.length === 0 ? "No check changed status." : null}
      </p>
      {changes.length > 0 && (
        <ul>
          {changes.map((f) => (
            <li key={f.id}>
              <strong>{f.label}</strong> {auditLabels[old.get(f.id)!]} →{" "}
              {auditLabels[f.tone]}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function SeoAuditReport({
  audit,
  previous,
}: {
  audit: SeoAuditResult
  previous?: SeoAuditResult
}) {
  const issues = audit.findings.filter(
    (f) => f.tone === "error" || f.tone === "warning",
  )
  const passed = audit.findings.filter((f) => f.tone === "pass")
  const notes = audit.findings.filter((f) => f.tone === "info")
  const errors = issues.filter((f) => f.tone === "error").length
  const warnings = issues.length - errors
  const [filter, setFilter] = useState(
    issues.length ? "Issues" : passed.length ? "Passed" : "Notes",
  )
  const reportRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const report = reportRef.current
    if (
      report &&
      (document.activeElement === document.body ||
        document.activeElement?.closest("#audit-form")) &&
      report.getBoundingClientRect().top > window.innerHeight * 0.45
    ) {
      report.focus({ preventScroll: true })
      report.scrollIntoView?.({ block: "start" })
    }
  }, [])
  const groups = [
    ["Issues", issues],
    ["Passed", passed],
    ["Notes", notes],
  ] as const
  const blocked = issues.some((f) => f.id === "indexing")
  const tone = errors ? "error" : warnings ? "warning" : "pass"
  const verdict = blocked
    ? "This page asks search engines to exclude it"
    : errors
      ? errors + (errors === 1 ? " critical issue" : " critical issues")
      : warnings
        ? warnings +
          (warnings === 1 ? " warning" : " warnings") +
          ", no critical issues"
        : "No issues detected"
  return (
    <div
      ref={reportRef}
      tabIndex={-1}
      role="region"
      aria-label="SEO audit results"
      className="audit-report audit-page-report"
    >
      <header>
        <div className="audit-overview">
          <div className="audit-score" data-tone={tone}>
            <strong>{audit.score}</strong>
            <span>/100</span>
          </div>
          <div>
            <h3>{audit.title || audit.finalUrl}</h3>
            {audit.title && <p>{audit.finalUrl}</p>}
            {audit.requestedUrl !== audit.finalUrl && (
              <p>Redirected from {audit.requestedUrl}</p>
            )}
          </div>
        </div>
        <div className="audit-verdict" data-tone={tone}>
          {verdict}
        </div>
        {previous &&
          previous.requestedUrl === audit.requestedUrl &&
          previous.finalUrl === audit.finalUrl && (
            <ScanChanges before={previous} after={audit} />
          )}
        <div className="audit-meta">
          <span>
            HTTP {audit.status} · {audit.responseTimeMs} ms ·{" "}
            <time dateTime={audit.scannedAt}>
              {new Date(audit.scannedAt).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </time>
          </span>
          <DownloadTextButton
            content={auditToMarkdown(audit)}
            filename="seo-audit.md"
            label="Export Markdown"
            mimeType="text/markdown;charset=utf-8"
          />
        </div>
      </header>
      <div className="audit-filters" role="group" aria-label="Filter checks">
        {groups.map(([name, rows]) => (
          <button
            key={name}
            type="button"
            disabled={!rows.length}
            aria-pressed={filter === name}
            onClick={() => setFilter(name)}
          >
            {name} <span>{rows.length}</span>
          </button>
        ))}
      </div>
      {groups.map(([name, rows]) => (
        <div
          key={name}
          hidden={filter !== name}
          className={name === "Issues" ? "audit-issues" : undefined}
        >
          {name === "Issues" ? (
            rows.map((f) => <Finding key={f.id} audit={audit} finding={f} />)
          ) : (
            <dl className="audit-evidence">
              {rows.map((f) => (
                <div key={f.id}>
                  <dt>{f.label}</dt>
                  <dd>{f.evidence}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      ))}
    </div>
  )
}

export function BulkAuditReport({ audit }: { audit: SeoAuditResult }) {
  const issues = audit.findings.filter(
    (f) => f.tone === "error" || f.tone === "warning",
  )
  const errors = issues.filter((f) => f.tone === "error").length
  const groups = groupedFindings(audit)
  return (
    <div className="audit-report">
      <header>
        <div className="audit-headline">
          <h3>{audit.title || audit.finalUrl}</h3>
          <strong
            data-tone={errors ? "error" : issues.length ? "warning" : "pass"}
          >
            {audit.score}/100
          </strong>
        </div>
        <p>{auditSummary(audit)}</p>
        <p>{audit.finalUrl}</p>
        {audit.requestedUrl !== audit.finalUrl && (
          <p>Redirected from {audit.requestedUrl}</p>
        )}
        <div className="audit-meta">
          <span>
            <time dateTime={audit.scannedAt}>
              {new Date(audit.scannedAt).toLocaleString()}
            </time>{" "}
            · HTTP {audit.status} · {audit.responseTimeMs} ms
          </span>
          <DownloadTextButton
            content={auditToMarkdown(audit)}
            filename="seo-audit.md"
            label="Export Markdown"
            mimeType="text/markdown;charset=utf-8"
          />
        </div>
        <div className="audit-counts">
          <span>{errors} critical</span>
          <span>
            {issues.length - errors}{" "}
            {issues.length - errors === 1 ? "warning" : "warnings"}
          </span>
          <span>
            {audit.findings.filter((f) => f.tone === "pass").length} passed
          </span>
          <span>
            {audit.findings.filter((f) => f.tone === "info").length} notes
          </span>
        </div>
      </header>
      {groups.map(([label, items]) => (
        <Disclosure
          key={label}
          className="audit-fold"
          summary={label + " (" + items.length + ")"}
        >
          {items.map((f) => (
            <Finding key={f.id} finding={f} />
          ))}
        </Disclosure>
      ))}
    </div>
  )
}
