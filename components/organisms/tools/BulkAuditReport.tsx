import { useMemo, useEffect, useRef, useState } from "react"
import { ArrowDown, ArrowUp } from "lucide-react"
import { batchSummary, type ScanResult } from "@/lib/tools/bulk-seo-audit"
import { auditLabels } from "@/lib/tools/seo-audit"
import { SeoAuditReport } from "./SeoAuditReport"
import { DownloadTextButton } from "./ToolWorkspaceUi"

const columns = [
  ["url", "Page"],
  ["score", "Score"],
  ["critical", "Critical"],
  ["warnings", "Warnings"],
] as const
type Column = (typeof columns)[number][0]

export function BulkAuditReport({
  results,
  loading,
  retry,
}: {
  results: ScanResult[]
  loading: boolean
  retry: (urls: string[]) => void
}) {
  const { rows, issues, failed, markdown } = useMemo(
    () => batchSummary(results),
    [results],
  )
  const [{ column, asc }, sort] = useState<{ column: Column; asc: boolean }>({
    column: "critical",
    asc: false,
  })
  const [selected, select] = useState("")
  const current = rows.find((row) => row.url === selected)
  const summary = useRef<HTMLDivElement>(null)
  const details = useRef<HTMLDivElement>(null)
  function jump(target: HTMLElement | null) {
    target?.focus({ preventScroll: true })
    target?.scrollIntoView?.({ block: "start" })
  }
  useEffect(() => {
    if (
      document.activeElement === document.body ||
      document.activeElement?.closest("#bulk-form")
    )
      jump(summary.current)
  }, [])
  function show(url: string) {
    select(url)
    jump(details.current)
  }
  const critical = rows.reduce((n, row) => n + row.critical, 0)
  const warnings = rows.reduce((n, row) => n + row.warnings, 0)
  const sorted = [...rows].sort((a, b) => {
    const delta =
      column === "url" ? a.url.localeCompare(b.url) : a[column] - b[column]
    return (
      (asc ? delta : -delta) || a.score - b.score || b.warnings - a.warnings
    )
  })
  return (
    <div
      ref={summary}
      className="bulk-results audit-report"
      tabIndex={-1}
      role="region"
      aria-label="Bulk audit results"
    >
      <div className="bulk-heading">
        <h3>Batch results</h3>
        <DownloadTextButton
          content={markdown}
          filename="bulk-seo-audit.md"
          label="Export batch"
          mimeType="text/markdown;charset=utf-8"
          disabled={loading}
        />
      </div>
      <p role="status">
        {loading
          ? "Retrying failed pages…"
          : `${rows.length} of ${results.length} scanned · ${failed.length} failed · ${critical} critical · ${warnings} ${warnings === 1 ? "warning" : "warnings"}`}
      </p>
      {!!failed.length && (
        <section className="bulk-failures">
          <div className="bulk-heading">
            <h4>
              Couldn’t scan {failed.length}{" "}
              {failed.length === 1 ? "page" : "pages"}
            </h4>
            {failed.length > 1 && (
              <button
                className="tools-text-link"
                disabled={loading}
                onClick={() => retry(failed.map((r) => r.url))}
              >
                Retry all failed
              </button>
            )}
          </div>
          {failed.map((r) => (
            <div key={r.url} className="bulk-heading">
              <p>
                {r.url}
                <br />
                {r.error || "Scan failed"}
              </p>
              <button
                className="tools-text-link"
                disabled={loading}
                aria-label={"Retry " + r.url}
                onClick={() => retry([r.url])}
              >
                Retry
              </button>
            </div>
          ))}
        </section>
      )}
      {!!rows.length && (
        <>
          <table className="bulk-table">
            <caption className="sr-only">
              Select a page to see all 28 checks. Select a column to sort.
            </caption>
            <thead>
              <tr>
                {columns.map(([key, name]) => (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={
                      column === key
                        ? asc
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    <button
                      onClick={() =>
                        sort({
                          column: key,
                          asc:
                            key === column
                              ? !asc
                              : key === "score" || key === "url",
                        })
                      }
                    >
                      {name}
                      {column === key &&
                        (asc ? (
                          <ArrowUp size={13} aria-hidden />
                        ) : (
                          <ArrowDown size={13} aria-hidden />
                        ))}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr key={row.url} data-selected={selected === row.url}>
                  <th scope="row">
                    <button
                      className="tools-text-link"
                      onClick={() => show(row.url)}
                    >
                      {row.url}
                    </button>
                  </th>
                  <td data-label="Score">{row.score}</td>
                  <td
                    data-label="Critical"
                    data-tone={row.critical ? "error" : undefined}
                  >
                    {row.critical}
                  </td>
                  <td
                    data-label="Warnings"
                    data-tone={row.warnings ? "warning" : undefined}
                  >
                    {row.warnings}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div ref={details} tabIndex={-1} className="bulk-detail">
            {current ? (
              <>
                <div className="bulk-heading">
                  <button
                    className="tools-text-link"
                    onClick={() => {
                      select("")
                      jump(summary.current)
                    }}
                  >
                    Back to all pages
                  </button>
                </div>
                <SeoAuditReport
                  key={current.url}
                  audit={current.audit}
                  filename={current.filename}
                />
              </>
            ) : (
              <>
                <h3>
                  {issues.length
                    ? "Issues by check"
                    : "No issues found on scanned pages"}
                </h3>
                {!!issues.length && (
                  <div className="bulk-issues">
                    {issues.map(
                      ({ pages, title, mixed, tone, sharedDetail, fix }) => (
                        <article key={title}>
                          <div className="bulk-heading">
                            <h4>{title}</h4>
                            <strong data-tone={mixed ? undefined : tone}>
                              {!mixed && auditLabels[tone] + " · "}
                              {sharedDetail && pages.length === rows.length
                                ? `All ${pages.length} scanned pages`
                                : `${pages.length} ${pages.length === 1 ? "page" : "pages"}`}
                            </strong>
                          </div>
                          {fix && <p>{fix}</p>}
                          {sharedDetail && (
                            <p className="bulk-evidence">{sharedDetail}</p>
                          )}
                          {(!sharedDetail || pages.length !== rows.length) && (
                            <ul
                              className={
                                sharedDetail ? "bulk-shared" : undefined
                              }
                            >
                              {pages.map(({ url, tone, detail }) => (
                                <li key={url}>
                                  <button
                                    className="tools-text-link"
                                    onClick={() => show(url)}
                                  >
                                    {url}
                                  </button>
                                  {!sharedDetail && (
                                    <span>
                                      {mixed && (
                                        <strong data-tone={tone}>
                                          {auditLabels[tone]} ·{" "}
                                        </strong>
                                      )}
                                      {detail}
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </article>
                      ),
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
