import { Fragment, useEffect, useMemo, useRef, useState } from "react"
import { Checkbox } from "@/components/atoms/checkbox"
import { SkeletonLine, SkeletonRegion } from "@/components/atoms/skeleton"
import { auditLabels, type SeoAuditResult } from "@/lib/tools/seo-audit"
import {
  comparisonDownloads,
  comparisonHighlights,
  comparisonSections,
} from "@/lib/tools/seo-comparison"
import { ScanFailures, type MultiReportProps } from "./ScanFailures"
import { DownloadTextButton } from "./ToolWorkspaceUi"

export function ComparisonSkeleton({ pages }: { pages: number }) {
  return (
    <SkeletonRegion label="Comparing pages" className="mt-6 space-y-4">
      <SkeletonLine className="w-52 text-xl" />
      <div className="comparison-loading">
        {Array.from({ length: pages }, (_, index) => (
          <div key={index}>
            <SkeletonLine className="w-4/5" />
            <SkeletonLine className="w-1/2 text-2xl" />
            {[0, 1, 2, 3].map((row) => (
              <SkeletonLine key={row} className="w-2/3" />
            ))}
          </div>
        ))}
      </div>
    </SkeletonRegion>
  )
}

function pageName(page: SeoAuditResult) {
  return page.requestedUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")
}

function ComparisonMatrix({
  pages,
  onlyDifferences,
}: {
  pages: SeoAuditResult[]
  onlyDifferences: boolean
}) {
  const sections = comparisonSections(pages)
  const span = pages.length + 1
  const highlights = comparisonHighlights(pages)
  const shortNames = pages.map(pageName)
  const names = pages.map((page, index) =>
    shortNames.indexOf(shortNames[index]) ===
    shortNames.lastIndexOf(shortNames[index])
      ? shortNames[index]
      : page.requestedUrl,
  )
  const longUrls = pages.some(
    (page) => page.requestedUrl.length > 56 || page.finalUrl.length > 56,
  )
  return (
    <>
      {!onlyDifferences && highlights.length > 0 && (
        <section className="compare-highlights">
          <h4>Key findings</h4>
          <ul>
            {highlights.slice(0, 3).map((item) => (
              <li key={item.label}>
                <strong>
                  {item.pages.length === pages.length
                    ? pages.length === 2
                      ? "Both pages"
                      : "All pages"
                    : item.pages.map((index) => names[index]).join(", ")}
                </strong>{" "}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {onlyDifferences &&
      !sections.some((section) => section.rows.some((row) => row.different)) ? (
        <p role="status">All measured values match.</p>
      ) : (
        <table className="compare-matrix" data-long-urls={longUrls}>
          <caption className="sr-only">
            SEO checks for the reference page and comparison pages
          </caption>
          <thead>
            <tr>
              <th scope="col">Metric</th>
              {pages.map((page, i) => (
                <th scope="col" key={page.requestedUrl}>
                  <small>{i === 0 ? "Reference" : "Page " + (i + 1)}</small>
                  {names[i]}
                  {page.finalUrl !== page.requestedUrl && (
                    <small>Redirects to {page.finalUrl}</small>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          {sections.map((section) => {
            const rows = section.rows.filter(
              (row) => !onlyDifferences || row.different,
            )
            if (!rows.length) return null
            return (
              <tbody key={section.name}>
                <tr className="compare-section">
                  <th scope="rowgroup" colSpan={span}>
                    {section.name}
                  </th>
                </tr>
                {rows.map(({ id, label, cells, fixes, commonLabel }) => (
                  <Fragment key={id}>
                    <tr data-metric={id}>
                      <th scope="row">{label}</th>
                      {cells.map(({ value, issue }, i) => (
                        <td key={pages[i].requestedUrl}>
                          {value}
                          {issue && (
                            <strong data-tone={issue.tone}>
                              {auditLabels[issue.tone]}
                              {value !== "Missing" &&
                                !commonLabel &&
                                " · " + issue.label}
                            </strong>
                          )}
                          {fixes.length > 1 && issue?.recommendation && (
                            <p>{issue.recommendation}</p>
                          )}
                        </td>
                      ))}
                    </tr>
                    {fixes.length === 1 && (
                      <tr className="compare-fix">
                        <td colSpan={span}>
                          <b>{commonLabel || "How to fix it"}</b> {fixes[0]}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            )
          })}
        </table>
      )}
    </>
  )
}

export function ComparisonReport({
  results,
  loading,
  retry,
}: MultiReportProps) {
  const region = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [primary, setPrimary] = useState("")
  const [secondary, setSecondary] = useState("")
  const [onlyDifferences, setOnlyDifferences] = useState(false)
  const successful = useMemo(
    () => results.flatMap((r) => (r.audit ? [r.audit] : [])),
    [results],
  )
  const failed = results.filter((r) => !r.audit)
  const reference =
    successful.find((page) => page.requestedUrl === primary) ?? successful[0]
  const others = successful.filter((page) => page !== reference)
  const peer =
    others.find((page) => page.requestedUrl === secondary) ?? others[0]
  const narrow =
    width > 0 && width < 150 + successful.length * 155 && successful.length > 2
  const downloads = useMemo(
    () =>
      comparisonDownloads(
        reference
          ? [reference, ...successful.filter((page) => page !== reference)]
          : [],
      ),
    [reference, successful],
  )
  useEffect(() => {
    const element = region.current
    if (!element) return
    if (
      document.activeElement === document.body ||
      document.activeElement?.closest("#compare-form")
    ) {
      element.focus({ preventScroll: true })
      element.scrollIntoView?.({ block: "start" })
    }
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const ready = !!reference && !!peer
  return (
    <div
      className="audit-report compare-results"
      ref={region}
      tabIndex={-1}
      role="region"
      aria-label="SEO comparison results"
    >
      <div className="bulk-heading">
        <h3>Page comparison</h3>
        {ready && (
          <div className="compare-exports">
            <DownloadTextButton
              content={downloads.csv}
              filename="seo-comparison.csv"
              label="Export CSV"
              mimeType="text/csv;charset=utf-8"
              disabled={loading}
            />
            <DownloadTextButton
              content={downloads.markdown}
              filename="seo-comparison.md"
              label="Export Markdown"
              mimeType="text/markdown;charset=utf-8"
              disabled={loading}
            />
          </div>
        )}
      </div>
      <p role="status">
        {loading
          ? "Retrying failed scans…"
          : `${successful.length} of ${results.length} pages scanned. ${ready ? "Exports include all scanned pages." : "Two successful scans are needed to compare."}`}
      </p>
      <ScanFailures failed={failed} loading={loading} retry={retry} />
      {ready && (
        <>
          <div className="compare-controls">
            <label>
              Reference page
              <select
                value={reference.requestedUrl}
                onChange={(e) => {
                  if (e.target.value === peer.requestedUrl)
                    setSecondary(reference.requestedUrl)
                  setPrimary(e.target.value)
                }}
              >
                {successful.map((page) => (
                  <option key={page.requestedUrl} value={page.requestedUrl}>
                    {page.requestedUrl}
                  </option>
                ))}
              </select>
            </label>
            {narrow && (
              <label>
                Compare with
                <select
                  value={peer.requestedUrl}
                  onChange={(e) => setSecondary(e.target.value)}
                >
                  {others.map((page) => (
                    <option key={page.requestedUrl} value={page.requestedUrl}>
                      {page.requestedUrl}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="compare-toggle">
              <Checkbox
                checked={onlyDifferences}
                onCheckedChange={(value) => setOnlyDifferences(value === true)}
              />
              Show differences only
            </label>
          </div>
          {new Set(successful.map((p) => p.finalUrl)).size !==
            successful.length && (
            <p>
              Some URLs lead to the same page. Check the redirect destinations
              below.
            </p>
          )}
          <ComparisonMatrix
            pages={narrow ? [reference, peer] : [reference, ...others]}
            onlyDifferences={onlyDifferences}
          />
        </>
      )}
    </div>
  )
}
