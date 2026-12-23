import {
  auditToMarkdown,
  type AuditFinding,
  type SeoAuditResult,
} from "./seo-audit"

export type ScanResult = { url: string; audit?: SeoAuditResult; error?: string }

export function parseBatch(raw: string) {
  const unique = new Set<string>()
  const invalid: number[] = []
  const duplicates: number[] = []
  raw.split(/\r?\n/).forEach((line, index) => {
    const input = line.trim()
    if (!input) return
    try {
      const url = new URL(
        /^[a-z][a-z\d+.-]*:/i.test(input) ? input : "https://" + input,
      )
      url.hash = ""
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password ||
        (!url.hostname.includes(".") && !url.hostname.startsWith("[")) ||
        /\.(local|localhost)$/.test(url.hostname) ||
        url.href.length > 2048 ||
        /\s/.test(input)
      ) {
        invalid.push(index + 1)
        return
      }
      if (unique.has(url.href)) duplicates.push(index + 1)
      unique.add(url.href)
    } catch {
      invalid.push(index + 1)
    }
  })
  return { urls: [...unique], duplicates, invalid }
}

const sharedLabels: Record<string, string> = {
  "html-size": "HTML exceeds the suggested size",
  "response-time": "Server response is slower than suggested",
  "url-length": "URL exceeds 100 characters",
  "image-alt": "Images are missing alt attributes",
  "lazy-images": "Images lack native lazy loading",
  "heading-order": "Headings skip a level",
  content: "Initial HTML has fewer than 200 words",
  schema: "Structured data contains invalid JSON",
}

export function batchSummary(results: ScanResult[]) {
  const groups = new Map<string, { url: string; finding: AuditFinding }[]>()
  const rows = results.flatMap(({ audit, url }, index) => {
    if (!audit) return []
    let critical = 0,
      warnings = 0
    for (const finding of audit.findings) {
      if (finding.tone === "error") critical++
      else if (finding.tone === "warning") warnings++
      else continue
      // Keep opposite fixes (missing vs multiple headings, short vs long text) separate.
      const key = finding.id + "-" + (sharedLabels[finding.id] ?? finding.label)
      const entries = groups.get(key) ?? []
      entries.push({ url, finding })
      groups.set(key, entries)
    }
    const slug = url
      .replace(/^https?:\/\//, "")
      .replace(/[^a-z0-9.-]+/gi, "-")
      .slice(0, 80)
    return [
      {
        url,
        score: audit.score,
        critical,
        warnings,
        audit,
        filename: `seo-audit-${index + 1}-${slug}.md`,
      },
    ]
  })
  const issues = Array.from(groups.values())
    .map((entries) =>
      entries.sort(
        (a, b) =>
          Number(b.finding.tone === "error") -
          Number(a.finding.tone === "error"),
      ),
    )
    .sort(
      (a, b) =>
        b.length - a.length ||
        Number(b[0].finding.tone === "error") -
          Number(a[0].finding.tone === "error"),
    )
  const failed = results.filter((r) => !r.audit)
  const markdown = [
    "# Bulk SEO audit",
    ...results.map((r) =>
      r.audit
        ? auditToMarkdown(r.audit)
        : `Failed to scan ${r.url} — ${r.error ?? "Unknown error"}`,
    ),
  ].join("\n\n")
  const grouped = issues.map((entries) => {
    const first = entries[0].finding
    const title =
      entries.length > 1 ? (sharedLabels[first.id] ?? first.label) : first.label
    const mixed = entries.some(({ finding }) => finding.tone !== first.tone)
    const commonFix = entries.every(
      ({ finding }) => finding.recommendation === first.recommendation,
    )
    const pages = entries.map(({ url, finding }) => {
      // Preserve the actual counts and heading levels when the group title is generic.
      const evidence =
        title === finding.label || finding.measurement
          ? finding.evidence
          : finding.id === "image-alt"
            ? finding.label + ". " + finding.evidence
            : finding.label
      return {
        url,
        tone: finding.tone,
        detail: commonFix
          ? evidence
          : [evidence, finding.recommendation].join(" "),
      }
    })
    const sharedDetail =
      !mixed &&
      pages.length > 1 &&
      pages.every((page) => page.detail === pages[0].detail)
        ? pages[0].detail
        : undefined
    return {
      pages,
      title,
      mixed,
      tone: first.tone,
      sharedDetail,
      fix: commonFix ? first.recommendation : undefined,
    }
  })
  return { rows, issues: grouped, failed, markdown }
}
