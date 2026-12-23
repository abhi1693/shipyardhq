import type { PageSpeedReport } from "./page-speed-report"
import { assessVitals, scoreRating } from "./web-vitals"
import { csvCell, markdownCell } from "./report-cells"

export function fieldAssessment(report: PageSpeedReport) {
  const page = assessVitals(report.loadingExperience?.metrics)
  const origin = assessVitals(report.originLoadingExperience?.metrics)
  const useOrigin = !page.available.length && origin.available.length > 0
  const field = useOrigin ? origin : page
  const scope = !field.available.length
    ? "No field data"
    : useOrigin || report.loadingExperience?.origin_fallback
      ? "Site-wide"
      : "This page"
  const attention = field.values
    .filter((m) => m.excess)
    .sort((a, b) => Number(b.rating === "Poor") - Number(a.rating === "Poor"))
  const summary =
    field.verdict === "Insufficient data"
      ? "Google has too few real visits for a verdict. Use the simulated test below to investigate this page."
      : attention.length
        ? attention
            .map((m) => m.name + " is " + m.excess + " above the good range.")
            .join(" ")
        : field.available.length === 3
          ? "All three metrics are in the good range."
          : "Loading and stability passed. Google had too few interactions to assess responsiveness."
  return { ...field, scope, attention, summary }
}

export function vitalsDownloads(reports: PageSpeedReport[]) {
  const rows = [
    [
      "Device",
      "URL",
      "Test time",
      "Source",
      "Metric",
      "Value",
      "Rating",
      "Next step or evidence",
    ],
  ]
  for (const report of reports) {
    const { strategy, lighthouseResult: lab } = report
    const field = fieldAssessment(report)
    function add(
      source: string,
      name: string,
      value: string,
      rating = "",
      notes = "",
    ) {
      rows.push([
        strategy,
        lab.finalUrl ?? "",
        lab.fetchTime ?? "",
        source,
        name,
        value,
        rating,
        notes,
      ])
    }
    add(field.scope, "Assessment", field.verdict, "", field.summary)
    for (const m of field.values)
      add(
        field.scope,
        m.fullName,
        m.display,
        m.rating,
        m.excess ? m.action : "",
      )
    for (const c of Object.values(lab.categories))
      add(
        "Lighthouse",
        c.title,
        c.score == null ? "—" : String(Math.round(c.score * 100)),
        scoreRating(c.score),
      )
    for (const [id, a] of Object.entries(lab.audits)) {
      const savings = a.details?.overallSavingsMs
      add(
        "Lab",
        a.title ?? id,
        a.displayValue ?? String(a.numericValue ?? "—"),
        scoreRating(a.score),
        savings
          ? [
              Math.round(savings) + " ms estimated savings",
              ...(a.details?.resources ?? []),
            ].join(" ")
          : "",
      )
    }
    for (const f of report.findings)
      add(
        "Finding",
        f.title,
        f.category,
        "",
        [f.description, ...f.elements].filter(Boolean).join(" "),
      )
    for (const a of report.agenticAudits ?? [])
      add(
        "Agentic Browsing",
        a.title,
        a.displayValue ?? "",
        a.score == null ? a.mode : scoreRating(a.score),
        a.description,
      )
  }
  const lines = rows.map(
    (row) => "| " + row.map(markdownCell).join(" | ") + " |",
  )
  lines.splice(1, 0, "|" + rows[0].map(() => " --- |").join(""))
  return {
    csv: rows.map((row) => row.map(csvCell).join(",")).join("\r\n"),
    markdown: "# Core Web Vitals\n\n" + lines.join("\n"),
  }
}
