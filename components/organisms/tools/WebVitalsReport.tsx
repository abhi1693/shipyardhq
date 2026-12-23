import "./web-vitals-report.css"
import type {
  AgenticAudit,
  PageSpeedReport,
} from "@/lib/tools/page-speed-report"
import { assessVitals, scoreRating } from "@/lib/tools/web-vitals"
import { Disclosure } from "@/components/atoms/disclosure"
import { Button } from "@/components/atoms/button"
import { fieldAssessment, vitalsDownloads } from "@/lib/tools/vitals-report"
import { DownloadTextButton } from "./ToolWorkspaceUi"

const labMetrics = [
  [
    "largest-contentful-paint",
    "Largest contentful paint",
    "Time until the largest image or text appeared",
  ],
  [
    "total-blocking-time",
    "Total blocking time",
    "Time long tasks kept the page from responding",
  ],
  [
    "cumulative-layout-shift",
    "Cumulative layout shift",
    "Unexpected movement during the test",
  ],
  [
    "first-contentful-paint",
    "First contentful paint",
    "Time until the first text or image appeared",
  ],
  ["speed-index", "Speed index", "How quickly the visible page filled in"],
] as const

const auditAdvice: Record<string, string> = {
  "server-response-time":
    "Open the first document request in the Network panel. Check how much time went to redirects and how long the server took to send the first byte.",
  redirects: "Link directly to the final URL to avoid extra round trips.",
  "unused-javascript":
    "Use the Coverage panel to find unused scripts. Load them only on pages that need them.",
  "unused-css-rules":
    "Use CSS coverage to identify unused styles and split them by page.",
  "button-name":
    "Name the button with visible text or an aria-label that describes its action.",
  "aria-prohibited-attr":
    "Remove ARIA attributes that the element’s role does not support.",
  "color-contrast":
    "Increase the contrast between the flagged text and its background, then rerun the test.",
  "total-blocking-time":
    "Inspect long tasks in a performance trace. Split heavy JavaScript work so the browser can respond between tasks.",
  "largest-contentful-paint":
    "Inspect the largest image or text block and check when its resources start loading.",
  "cumulative-layout-shift":
    "Reserve space for images, ads and embeds before their content arrives.",
}

function plainDescription(text?: string) {
  return text
    ?.replace(/\[Learn [^\]]+\]\([^)]+\)\.?/gi, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`/g, "")
    .trim()
}

function Status({ label }: { label: string }) {
  return (
    <span className="vitals-status" data-rating={label}>
      {label}
    </span>
  )
}

function agenticStatus(audit: AgenticAudit) {
  switch (audit.mode) {
    case "numeric":
    case "binary":
    case "metricSavings":
      if (audit.score == null) return "Unavailable"
      return audit.score >= 0.9 ? "Passed" : "Failed"
    case "notApplicable":
      return "Not applicable"
    case "manual":
      return "Manual check"
    case "informative":
      return "Informational"
    case "error":
      return "Check error"
    default:
      return "Unavailable"
  }
}

function AgenticResults({ audits }: { audits: AgenticAudit[] }) {
  const checks = audits.map((a) => ({ ...a, status: agenticStatus(a) }))
  const assessed = checks
    .filter((a) => ["Failed", "Passed", "Check error"].includes(a.status))
    .sort(
      (a, b) => Number(a.status === "Passed") - Number(b.status === "Passed"),
    )
  const other = checks.filter((a) => !assessed.includes(a))
  function rows(list: typeof checks) {
    return (
      <dl className="vitals-diagnostics">
        {list.map((a) => (
          <div key={a.id}>
            <dt>
              <b>{a.title}</b>
              {a.status === "Failed" && (
                <small>{plainDescription(a.description)}</small>
              )}
            </dt>
            <dd>
              {a.displayValue && <strong>{a.displayValue}</strong>}
              <Status label={a.status} />
            </dd>
          </div>
        ))}
      </dl>
    )
  }
  return (
    <section>
      <h3>Agentic Browsing</h3>
      {assessed.length ? (
        <>
          <p className="mb-4 font-semibold">
            {assessed.filter((a) => a.status === "Passed").length} of{" "}
            {assessed.length} checks passed
          </p>
          {rows(assessed)}
        </>
      ) : (
        <p>
          {checks.length
            ? "No pass or fail results were available for this run."
            : "Google returned no Agentic Browsing checks for this run."}
        </p>
      )}
      {other.length > 0 && (
        <Disclosure
          className="vitals-elements mt-4"
          summary={`Other checks (${other.length})`}
        >
          {rows(other)}
        </Disclosure>
      )}
    </section>
  )
}

function MetricRanges({
  metric,
}: {
  metric: ReturnType<typeof assessVitals>["values"][number]
}) {
  const shares = metric.shares
  return (
    <div className="vitals-ranges">
      {shares && (
        <>
          <small>Share of visits</small>
          <div className="vitals-distribution" aria-hidden="true">
            {metric.ranges.map((range, i) => (
              <span
                key={range.label}
                data-rating={range.label}
                style={{ flexGrow: shares[i] }}
              />
            ))}
          </div>
        </>
      )}
      <ul aria-label={`${metric.short} thresholds`}>
        {metric.ranges.map((range, i) => (
          <li key={range.label} data-rating={range.label}>
            <span>{range.label}</span>
            <span>{range.interval}</span>
            {shares && <span>{Math.round(shares[i] * 100)}%</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Evidence({ elements }: { elements?: string[] }) {
  if (!elements?.length) return null
  return (
    <div className="vitals-elements">
      <small>Affected elements</small>
      {elements.map((selector) => (
        <code key={selector}>{selector}</code>
      ))}
    </div>
  )
}

type Lab = PageSpeedReport["lighthouseResult"]

function duration(ms: number) {
  return ms >= 1000
    ? Number((ms / 1000).toFixed(2)) + " s"
    : Math.round(ms) + " ms"
}

function labValue(lab: Lab, id: string) {
  const audit = lab.audits[id]
  if (audit?.displayValue) return audit.displayValue
  if (audit?.numericValue == null) return "—"
  return id === "cumulative-layout-shift"
    ? String(audit.numericValue)
    : duration(audit.numericValue)
}

function LabScores({ lab, compact = false }: { lab: Lab; compact?: boolean }) {
  const categories = [
    "performance",
    "accessibility",
    "best-practices",
    "seo",
  ].filter((id) => lab.categories[id])
  return (
    <dl
      className={compact ? "vitals-scoreline" : "vitals-diagnostics"}
      aria-label="Lighthouse scores out of 100"
    >
      {categories.map((id) => {
        const c = lab.categories[id]
        return (
          <div key={id}>
            <dt>{c.title}</dt>
            <dd>
              <strong>
                {c.score == null ? "—" : Math.round(c.score * 100)}
              </strong>
              {compact && c.score != null && <span>/100</span>}
              {(!compact || scoreRating(c.score) !== "Good") && (
                <Status label={scoreRating(c.score)} />
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

function DeviceComparison({ reports }: { reports: PageSpeedReport[] }) {
  const fields = reports.map(fieldAssessment)
  const includeField = fields.some((f) => f.available.length > 0)
  const rows = [
    ...(includeField
      ? [
          ["Real visits", ...fields.map((f) => f.scope)],
          ["Assessment", ...fields.map((f) => f.verdict)],
          ...fields[0].values.map((metric, i) => [
            metric.short,
            ...fields.map((f) => f.values[i].display),
          ]),
        ]
      : []),
    [
      "Lab performance",
      ...reports.map((r) => {
        const score = r.lighthouseResult.categories.performance?.score
        return score == null ? "—" : String(Math.round(100 * score))
      }),
    ],
    ...labMetrics
      .filter(([id]) => reports.some((r) => r.lighthouseResult.audits[id]))
      .map(([id, name]) => [
        name,
        ...reports.map((r) => labValue(r.lighthouseResult, id)),
      ]),
  ]
  return (
    <table className="vitals-compare">
      <caption>Mobile and desktop</caption>
      <thead>
        <tr>
          <th scope="col">Metric</th>
          <th scope="col">Mobile</th>
          <th scope="col">Desktop</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, ...values]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            {values.map((value, i) => (
              <td key={reports[i].strategy}>{value}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function WebVitalsReport({
  report,
  comparison,
  onCompare,
}: {
  report: PageSpeedReport
  comparison?: PageSpeedReport
  onCompare: () => void
}) {
  const lab = report.lighthouseResult
  const field = fieldAssessment(report)
  const { attention } = field
  const reports = comparison
    ? report.strategy === "mobile"
      ? [report, comparison]
      : [comparison, report]
    : [report]
  const downloads = vitalsDownloads(reports)
  const device = report.strategy === "mobile" ? "Mobile" : "Desktop"
  const savings = Object.entries(lab.audits)
    .filter(([, a]) => (a.details?.overallSavingsMs ?? 0) > 0)
    .sort(
      ([, a], [, b]) =>
        b.details!.overallSavingsMs! - a.details!.overallSavingsMs!,
    )
    .slice(0, 3)
  const findings = report.findings.filter(
    (f) => !savings.some(([id]) => id === f.id),
  )

  const time = lab.fetchTime ? new Date(lab.fetchTime) : null

  const hasField = field.available.length > 0
  const labFirst = field.verdict === "Insufficient data"
  const timestamp =
    time && !Number.isNaN(time.getTime())
      ? time.toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : null
  const metrics = [...attention, ...field.values.filter((m) => !m.excess)]
  return (
    <div className="vitals-report">
      <section aria-labelledby="vitals-verdict">
        <header>
          <h3 id="vitals-verdict">
            {labFirst ? (
              device + " Lighthouse results"
            ) : (
              <>
                Core Web Vitals <Status label={field.verdict} />
              </>
            )}
          </h3>
          {!comparison && (
            <Button type="button" variant="link" onClick={onCompare}>
              Compare with {report.strategy === "mobile" ? "desktop" : "mobile"}
            </Button>
          )}
        </header>
        <p className="vitals-context">
          {labFirst ? lab.finalUrl : device + " · " + (lab.finalUrl ?? "")}
          {labFirst && timestamp && " · " + timestamp}
        </p>
        {labFirst && (
          <>
            <LabScores lab={lab} compact />
            <p className="vitals-note">
              Lab scores only. Google lacks enough visitor data to assess Core
              Web Vitals.
            </p>
          </>
        )}
        {comparison && <DeviceComparison reports={reports} />}
        {hasField && (
          <p className="vitals-scope">
            {field.scope} · Real visits over 28 days · 75th percentile
          </p>
        )}

        {hasField && (
          <ul className="vitals-field">
            {metrics.map((m) => (
              <li key={m.short}>
                <div>
                  <h4>
                    {m.name} <abbr title={m.fullName}>{m.short}</abbr>
                  </h4>
                  <small>
                    {m.value == null
                      ? "Too few measurements"
                      : m.excess
                        ? m.excess + " above " + m.target.replace(" ", "\u00a0")
                        : "Within " + m.target}
                  </small>
                </div>
                <div className="vitals-value">
                  <strong>{m.display}</strong>
                  <Status label={m.rating} />
                </div>
                {m.excess && <p>{m.action}</p>}
              </li>
            ))}
          </ul>
        )}
        {hasField && (
          <Disclosure
            className="vitals-reference"
            summary={
              field.values.some((m) => m.shares)
                ? "Thresholds and visit breakdown"
                : "Metric thresholds"
            }
          >
            <div className="vitals-field-grid">
              {field.values.map((m) => (
                <div key={m.short}>
                  <h4>
                    {m.fullName} ({m.short})
                  </h4>
                  <MetricRanges metric={m} />
                </div>
              ))}
            </div>
          </Disclosure>
        )}
      </section>
      {(savings.length > 0 || findings.length > 0) && (
        <section>
          <h3>Page fixes</h3>
          <ul className="vitals-actions">
            {savings.map(([id, audit]) => (
              <li key={id}>
                <div className="vitals-fix-title">
                  <b>
                    {id === "server-response-time" && audit.numericValue != null
                      ? "Initial server response took " +
                        duration(audit.numericValue)
                      : (audit.title ?? id)}
                  </b>
                  <span className="vitals-saving">
                    Potential savings{" "}
                    <strong>
                      {duration(audit.details!.overallSavingsMs!)}
                    </strong>
                  </span>
                </div>
                <p>
                  {auditAdvice[id] ??
                    plainDescription(
                      report.findings.find((f) => f.id === id)?.description,
                    )}
                </p>
                {audit.details?.resources
                  ?.filter(
                    (resource) => !lab.finalUrl?.endsWith("//" + resource),
                  )
                  .map((resource) => (
                    <code key={resource}>{resource}</code>
                  ))}
                <Evidence
                  elements={report.findings.find((f) => f.id === id)?.elements}
                />
              </li>
            ))}
            {findings.map((f) => (
              <li key={f.category + f.id}>
                <div className="vitals-fix-title">
                  <b>{f.title}</b>
                  <small>
                    {lab.categories[f.category]?.title ?? f.category}
                  </small>
                </div>
                <p>{auditAdvice[f.id] ?? plainDescription(f.description)}</p>
                <Evidence elements={f.elements} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {!(comparison && labFirst) && (
        <section>
          <h3>{labFirst ? "Lab measurements" : "Lighthouse results"}</h3>
          {!labFirst && (
            <p className="vitals-context">
              One simulated {device.toLowerCase()} visit
              {timestamp && " · " + timestamp}
            </p>
          )}
          <div className={labFirst ? "vitals-measurements" : "vitals-lab"}>
            {!labFirst && (
              <div>
                <h4>Scores out of 100</h4>
                <LabScores lab={lab} />
              </div>
            )}
            <div>
              {!labFirst && <h4>Lab measurements</h4>}
              <dl className="vitals-diagnostics">
                {labMetrics.map(([id, name, help]) => {
                  const a = lab.audits[id]
                  if (!a) return null
                  const value = labValue(lab, id)
                  return (
                    <div key={id}>
                      <dt>
                        <span title={help}>{name}</span>
                      </dt>
                      <dd>
                        <strong>{value}</strong>
                        <Status label={scoreRating(a.score)} />
                      </dd>
                    </div>
                  )
                })}
              </dl>
            </div>
          </div>
        </section>
      )}
      {report.agenticAudits && <AgenticResults audits={report.agenticAudits} />}
      <footer>
        <strong>{comparison ? "Download both runs" : "Download report"}</strong>
        <div className="compare-exports">
          <DownloadTextButton
            content={downloads.csv}
            filename="core-web-vitals.csv"
            label="Export CSV"
            mimeType="text/csv;charset=utf-8"
          />
          <DownloadTextButton
            content={downloads.markdown}
            filename="core-web-vitals.md"
            label="Export Markdown"
            mimeType="text/markdown;charset=utf-8"
          />
        </div>
      </footer>
    </div>
  )
}
