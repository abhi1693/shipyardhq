import "./web-vitals-report.css"
import type {
  AgenticAudit,
  PageSpeedReport,
} from "@/lib/tools/page-speed-report"
import type { CSSProperties } from "react"
import { assessVitals, scoreRating } from "@/lib/tools/web-vitals"
import { Disclosure } from "@/components/atoms/disclosure"
import { ToolPanel } from "./ToolWorkspaceUi"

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
  "button-name":
    "Give each icon-only button a name that describes its action, using visible text or an aria-label.",
  "aria-prohibited-attr":
    "Inspect the flagged elements and remove ARIA attributes their roles do not support.",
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
    <ToolPanel
      id="vitals-agentic"
      title="Agentic Browsing"
      description="Experimental Lighthouse checks for how browser agents can read and use this page."
    >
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
    </ToolPanel>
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

export function WebVitalsReport({ report }: { report: PageSpeedReport }) {
  const lab = report.lighthouseResult
  const page = assessVitals(report.loadingExperience?.metrics)
  const origin = assessVitals(report.originLoadingExperience?.metrics)
  const useOrigin = !page.available.length && origin.available.length > 0
  const field = useOrigin ? origin : page
  const siteWide = useOrigin || report.loadingExperience?.origin_fallback
  const device = report.strategy === "mobile" ? "Mobile" : "Desktop"
  const categories = [
    "performance",
    "accessibility",
    "best-practices",
    "seo",
  ].filter((id) => lab.categories[id])
  const savings = Object.entries(lab.audits)
    .filter(([, a]) => (a.details?.overallSavingsMs ?? 0) > 0)
    .sort(
      ([, a], [, b]) =>
        b.details!.overallSavingsMs! - a.details!.overallSavingsMs!,
    )
    .slice(0, 3)
  const attention = field.values
    .filter((m) => m.rating === "Poor" || m.rating === "Needs improvement")
    .sort((a, b) => Number(b.rating === "Poor") - Number(a.rating === "Poor"))
  const findings = report.findings.filter(
    (f) => !savings.some(([id]) => id === f.id),
  )
  const hasActions = attention.length + savings.length + findings.length > 0
  const time = lab.fetchTime ? new Date(lab.fetchTime) : null
  return (
    <div className="vitals-report">
      <section className="vitals-assessment" aria-labelledby="vitals-verdict">
        <header>
          <div className="vitals-context">
            {device} <span>·</span> {lab.finalUrl}
          </div>
          <div className="vitals-title">
            <h3 id="vitals-verdict">Core Web Vitals assessment</h3>
            <Status label={field.verdict} />
          </div>
          <p>
            {field.verdict === "Insufficient data"
              ? "Google has too few real-user measurements for an overall verdict. The Lighthouse test below shows how this page performed in one run."
              : field.verdict === "Passed"
                ? "Loading speed and visual stability met Google’s targets."
                : attention.length
                  ? `${attention.map((m) => m.name).join(" and ")} missed the good range for real visitors.`
                  : "Loading speed and visual stability met their targets, but visitors experienced slow interactions."}
          </p>
        </header>
        {field.available.length > 0 ? (
          <div className="vitals-field">
            <p>
              {siteWide ? "Across this site" : "For this page"} · Last 28 days ·
              75th percentile
            </p>
            <div className="vitals-field-grid">
              {field.values.map((m) => (
                <div key={m.short}>
                  <h4>
                    {m.name} <abbr title={m.fullName}>{m.short}</abbr>
                  </h4>
                  <strong>{m.display}</strong>
                  <Status label={m.rating} />
                  <p>{m.detail}</p>
                  <MetricRanges metric={m} />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <Disclosure
            className="vitals-field vitals-reference"
            summary="View Core Web Vitals ranges"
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
      <ToolPanel
        id="vitals-lab"
        title="Lighthouse scores"
        description={`One simulated ${device.toLowerCase()} visit${time && !Number.isNaN(time.getTime()) ? " · " + time.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : ""}`}
      >
        <div className="vitals-scores">
          {categories.map((id) => {
            const c = lab.categories[id]
            const n = c.score == null ? null : Math.round(c.score * 100)
            const rating = scoreRating(c.score)
            return (
              <div key={id} data-rating={rating}>
                <div
                  className="vitals-ring"
                  style={{ "--score": `${n ?? 0}%` } as CSSProperties}
                >
                  <strong>{n ?? "—"}</strong>
                </div>
                <h4>{c.title}</h4>
                <Status label={rating} />
              </div>
            )
          })}
        </div>
        <p className="vitals-legend">
          Out of 100 · 90–100 good · 50–89 needs improvement · 0–49 poor
        </p>
      </ToolPanel>
      {report.agenticAudits && <AgenticResults audits={report.agenticAudits} />}
      {hasActions && (
        <ToolPanel id="vitals-actions" title="What to work on first">
          <ul className="vitals-actions">
            {attention.map((m) => (
              <li key={m.short}>
                <b>{m.name}</b>
                <p>
                  Real users measured {m.display}. Aim for {m.target} or less.
                </p>
                <p>{m.action}</p>
              </li>
            ))}
            {savings.map(([id, audit]) => (
              <li key={id}>
                <b>{audit.title ?? id}</b>
                <p>
                  Lighthouse estimates{" "}
                  {Math.round(
                    audit.details!.overallSavingsMs!,
                  ).toLocaleString()}{" "}
                  ms of potential savings.
                </p>
              </li>
            ))}
            {findings.map((f) => (
              <li key={f.category + f.id}>
                <small>{lab.categories[f.category]?.title ?? f.category}</small>
                <b>{f.title}</b>
                <p>{auditAdvice[f.id] ?? plainDescription(f.description)}</p>
                {f.elements.length > 0 && (
                  <Disclosure
                    className="vitals-elements"
                    summary="Show affected elements"
                  >
                    {f.elements.map((selector) => (
                      <code key={selector}>{selector}</code>
                    ))}
                  </Disclosure>
                )}
              </li>
            ))}
          </ul>
        </ToolPanel>
      )}
      <ToolPanel
        id="vitals-diagnostics"
        title="Lab measurements"
        description="Lighthouse measured these during the simulated visit."
      >
        <dl className="vitals-diagnostics">
          {labMetrics.map(([id, name, help]) => {
            const a = lab.audits[id]
            if (!a) return null
            const value =
              a.displayValue ??
              (a.numericValue == null
                ? "—"
                : id === "cumulative-layout-shift"
                  ? String(a.numericValue)
                  : Math.round(a.numericValue) + " ms")
            return (
              <div key={id}>
                <dt>
                  <b>{name}</b>
                  <small>{help}</small>
                </dt>
                <dd>
                  <strong>{value}</strong>
                  <Status label={scoreRating(a.score)} />
                </dd>
              </div>
            )
          })}
        </dl>
      </ToolPanel>
    </div>
  )
}
