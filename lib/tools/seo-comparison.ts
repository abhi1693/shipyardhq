import { csvCell, markdownCell } from "./report-cells"
import {
  auditLabels,
  auditScoring,
  type AuditFinding,
  type SeoAuditResult,
} from "./seo-audit"

type Metric = [
  id: string,
  label: string,
  read?: (page: SeoAuditResult) => string | number,
]
const sections: { name: string; metrics: Metric[] }[] = [
  {
    name: "Overview",
    metrics: [
      ["score", "Audit score", (p) => p.score + " / 100"],
      [
        "critical",
        "Critical issues",
        (p) => p.findings.filter((f) => f.tone === "error").length,
      ],
      [
        "warnings",
        "Warnings",
        (p) => p.findings.filter((f) => f.tone === "warning").length,
      ],
    ],
  },
  {
    name: "Search appearance",
    metrics: [
      ["title", "Page title", (p) => p.title || "Missing"],
      ["title-length", "Title length", (p) => p.title.length + " characters"],
      ["description", "Meta description", (p) => p.description || "Missing"],
      [
        "description-length",
        "Description length",
        (p) => p.description.length + " characters",
      ],
      ["canonical", "Canonical URL", (p) => p.canonical || "Missing"],
    ],
  },
  {
    name: "Indexing and delivery",
    metrics: [
      ["indexing", "Robots meta tag"],
      ["status", "HTTP status", (p) => p.status],
      [
        "https",
        "HTTPS",
        (p) => (new URL(p.finalUrl).protocol === "https:" ? "Yes" : "No"),
      ],
      ["url-length", "URL length"],
      ["url-format", "URL separators"],
    ],
  },
  {
    name: "Content and structure",
    metrics: [
      ["h1", "Main heading (H1)", (p) => p.h1.join(" · ") || "Missing"],
      ["headings", "Headings", (p) => p.headings],
      ["heading-order", "Heading order"],
      ["content", "Words", (p) => p.words],
      ["links", "Total links", (p) => p.links.total],
      ["internal-links", "Internal links", (p) => p.links.internal],
      ["external", "External links", (p) => p.links.external],
      ["images", "Images", (p) => p.images.total],
      [
        "image-alt",
        "Missing alt attributes",
        (p) =>
          p.images.missingAlt
            ? p.images.missingAlt +
              " · " +
              (p.findings.find((f) => f.id === "image-alt")?.evidence ?? "")
            : 0,
      ],
      ["lazy-images", "Lazy-loaded images", (p) => p.images.lazy],
    ],
  },
  {
    name: "Structured data and sharing",
    metrics: [
      ["schema", "JSON-LD syntax"],
      ["open-graph", "Open Graph"],
      ["twitter", "X card"],
      ["favicon", "Site icon"],
    ],
  },
  {
    name: "Language and display",
    metrics: [
      ["language", "Page language"],
      ["hreflang", "Language alternates"],
      ["viewport", "Mobile viewport"],
      ["charset", "Character encoding"],
      ["doctype", "HTML doctype"],
    ],
  },
  {
    name: "Performance",
    metrics: [
      ["response-time", "Server response", (p) => p.responseTimeMs + " ms"],
      [
        "html-size",
        "Uncompressed HTML",
        (p) => p.sizeBytes.toLocaleString("en-US") + " bytes",
      ],
    ],
  },
]

function actionable(f?: AuditFinding) {
  return f?.tone === "warning" || f?.tone === "error"
}

export function comparisonSections(pages: SeoAuditResult[]) {
  const findings = pages.map(
    (page) => new Map(page.findings.map((f) => [f.id, f])),
  )
  return sections.map(({ name, metrics }) => ({
    name,
    rows: metrics.map(([id, label, read]) => {
      const cells = pages.map((page, i) => {
        const finding = findings[i].get(id)
        const value = String(
          read ? read(page) : (finding?.evidence ?? "Unavailable"),
        )
        const issue = actionable(finding) ? finding : undefined
        return { value, issue }
      })
      const different = cells.some(
        (c) =>
          c.value !== cells[0].value ||
          c.issue?.tone !== cells[0].issue?.tone ||
          c.issue?.label !== cells[0].issue?.label,
      )
      const fixes = [
        ...new Set(cells.map((c) => c.issue?.recommendation).filter(Boolean)),
      ]
      const commonLabel =
        fixes.length === 1 &&
        cells.every((c) => c.issue?.label === cells[0].issue?.label)
          ? cells[0]?.issue?.label
          : undefined
      return { id, label, cells, different, fixes, commonLabel }
    }),
  }))
}

export function comparisonHighlights(pages: SeoAuditResult[]) {
  const problems = new Map<
    string,
    { label: string; pages: number[]; critical: boolean }
  >()
  pages.forEach((page, index) => {
    for (const finding of page.findings) {
      if (!actionable(finding)) continue
      const key = finding.measurement ? finding.id : finding.label
      const item = problems.get(key) ?? {
        label: finding.label,
        pages: [],
        critical: false,
      }
      item.pages.push(index)
      item.critical ||= finding.tone === "error"
      if (item.pages.length > 1 && finding.measurement) {
        if (finding.id === "html-size")
          item.label = "HTML exceeds the suggested size"
        if (finding.id === "response-time")
          item.label = "Server response is slower than suggested"
      }
      problems.set(key, item)
    }
  })
  return [...problems.values()].sort(
    (a, b) =>
      Number(b.critical) - Number(a.critical) ||
      Number(a.pages.length === pages.length) -
        Number(b.pages.length === pages.length) ||
      b.pages.length - a.pages.length,
  )
}

export function comparisonDownloads(pages: SeoAuditResult[]) {
  const rows = [
    ["Section", "Metric", ...pages.map((p) => p.requestedUrl)],
    ["Overview", "Final URL", ...pages.map((p) => p.finalUrl)],
  ]
  for (const { name, rows: metrics } of comparisonSections(pages)) {
    for (const { label, cells } of metrics) {
      rows.push([
        name,
        label,
        ...cells.map(({ value, issue }) =>
          issue
            ? [
                value,
                auditLabels[issue.tone],
                issue.label,
                issue.recommendation,
              ]
                .filter(Boolean)
                .join(" · ")
            : value,
        ),
      ])
    }
  }
  const lines = rows.map(
    (row) => "| " + row.map(markdownCell).join(" | ") + " |",
  )
  lines.splice(1, 0, "|" + " --- |".repeat(rows[0].length))
  return {
    csv: rows.map((row) => row.map(csvCell).join(",")).join("\r\n"),
    markdown: [
      "# SEO page comparison",
      "",
      "The first page is the reference.",
      "",
      ...lines,
      "",
      auditScoring,
    ].join("\n"),
  }
}
