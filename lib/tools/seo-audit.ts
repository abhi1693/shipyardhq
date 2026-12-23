export type AuditTone = "pass" | "warning" | "error" | "info"

export type AuditFinding = {
  id: string
  label: string
  tone: AuditTone
  evidence: string
  recommendation?: string
  measurement?: { actual: string; target: string; ratio: number }
}

export type SeoAuditResult = {
  requestedUrl: string
  finalUrl: string
  status: number
  responseTimeMs: number
  sizeBytes: number
  score: number
  title: string
  description: string
  canonical: string
  h1: string[]
  headings: number
  words: number
  links: { total: number; internal: number; external: number }
  images: { total: number; missingAlt: number; lazy: number }
  findings: AuditFinding[]
  scannedAt: string
}

type AnalyzeInput = {
  requestedUrl: string
  finalUrl: string
  status: number
  responseTimeMs: number
  sizeBytes: number
  html: string
  robotsTxt?: { found: boolean; mentionsSitemap: boolean }
  sitemap?: { found: boolean }
}

type Attributes = Record<string, string>

function decodeEntities(value: string) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
}

function stripTags(value: string) {
  return decodeEntities(value.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim()
}

function attributes(tag: string): Attributes {
  const output: Attributes = {}
  const pattern =
    /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
  for (const match of tag.matchAll(pattern)) {
    const key = match[1]?.toLowerCase()
    if (key && !key.startsWith("<"))
      output[key] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "")
  }
  return output
}

function tags(html: string, name: string) {
  return html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? []
}

function firstContent(html: string, pattern: RegExp) {
  const match = html.match(pattern)
  return match?.[1] ? stripTags(match[1]) : ""
}

function meta(html: string, key: string) {
  const normalized = key.toLowerCase()
  for (const tag of tags(html, "meta")) {
    const attrs = attributes(tag)
    if (
      (
        attrs.name ??
        attrs.property ??
        attrs["http-equiv"] ??
        ""
      ).toLowerCase() === normalized
    )
      return attrs.content?.trim() ?? ""
  }
  return ""
}

function link(html: string, rel: string) {
  for (const tag of tags(html, "link")) {
    const attrs = attributes(tag)
    if ((attrs.rel ?? "").toLowerCase().split(/\s+/).includes(rel))
      return attrs.href?.trim() ?? ""
  }
  return ""
}

function measuredCheck(
  id: "html-size" | "response-time",
  value: number,
): AuditFinding {
  const html = id === "html-size"
  const target = html ? 200_000 : 1000
  const critical = html ? 500_000 : 2500
  const tone =
    value <= target ? "pass" : value <= critical ? "warning" : "error"
  const format = (n: number) =>
    html
      ? n > 0 && n < 1000
        ? "<1 kB"
        : Math.round(n / 1000).toLocaleString("en-US") + " kB"
      : n.toLocaleString("en-US") + " ms"
  const actual = format(value)
  const goal = format(target)
  const name = html ? "HTML size" : "Server response time"
  return {
    id,
    tone,
    label:
      tone === "pass"
        ? name
        : `${name} is ${format(value - target)} above the suggested max`,
    evidence: `${actual}${html ? " uncompressed" : ""}. Suggested maximum: ${goal}.`,
    measurement: {
      actual,
      target: goal,
      ratio: value ? Math.min(1, target / value) : 1,
    },
    recommendation: html
      ? "Remove duplicate markup and move large inline scripts into separate files."
      : "Check for slow database queries and cache repeated work on the server.",
  }
}

export function analyzeSeoHtml(input: AnalyzeInput): SeoAuditResult {
  // Only inspect markup in the document, not tag examples embedded in scripts.
  const schemaTags: string[] = []
  const html = input.html.replace(
    /<!--[\s\S]*?-->|(<script\b[^>]*>)([\s\S]*?)<\/script\s*>/gi,
    (_, tag: string | undefined, body: string) => {
      if (
        tag &&
        attributes(tag).type?.toLowerCase().trim() === "application/ld+json"
      )
        schemaTags.push(body)
      return " "
    },
  )
  const title = firstContent(html, /<title\b[^>]*>([\s\S]*?)<\/title>/i)
  const description = meta(html, "description")
  const canonical = link(html, "canonical")
  const robots = tags(html, "meta")
    .map(attributes)
    .filter((tag) => tag.name?.toLowerCase() === "robots")
    .map((tag) => tag.content)
    .filter(Boolean)
    .join(", ")
  const noindex = /(?:^|[,\s])(?:none|noindex)(?:$|[,\s])/i.test(robots)
  const viewport = meta(html, "viewport")
  const charset =
    tags(html, "meta").some((tag) => Boolean(attributes(tag).charset)) ||
    /<meta\b[^>]*http-equiv=["']?content-type/i.test(html)
  const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)]
    .map((match) => stripTags(match[1] ?? ""))
    .filter(Boolean)
  const headingLevels = [...html.matchAll(/<h([1-6])\b[^>]*>/gi)].map((match) =>
    Number(match[1]),
  )
  const jump = headingLevels.findIndex(
    (level, index) =>
      index > 0 && level > (headingLevels[index - 1] ?? level) + 1,
  )
  const skippedHeading = jump > 0
  const previousLevel = headingLevels[jump - 1] ?? 0
  const cleanedText = stripTags(
    html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " "),
  )
  const words =
    cleanedText.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0
  const baseUrl = new URL(input.finalUrl)
  const anchorHrefs = tags(html, "a")
    .map((tag) => attributes(tag).href)
    .filter(Boolean)
  const classifiedLinks = anchorHrefs
    .flatMap((href) => {
      try {
        const url = new URL(href, baseUrl)
        return [url.protocol.startsWith("http") ? url : null]
      } catch {
        return []
      }
    })
    .filter(Boolean) as URL[]
  const internal = classifiedLinks.filter(
    (url) => url.hostname === baseUrl.hostname,
  ).length
  const external = classifiedLinks.length - internal
  const imageTags = tags(html, "img")
  const missingAlt = imageTags.filter(
    (tag) => attributes(tag).alt === undefined,
  ).length
  const lazyImages = imageTags.filter(
    (tag) => attributes(tag).loading?.toLowerCase() === "lazy",
  ).length
  const invalidSchema = schemaTags.flatMap((body, index) => {
    try {
      JSON.parse(body)
      return []
    } catch {
      return [index + 1]
    }
  })
  const ogTitle = meta(html, "og:title")
  const ogDescription = meta(html, "og:description")
  const ogImage = meta(html, "og:image")
  const twitterCard = meta(html, "twitter:card")
  const lang = attributes(tags(html, "html")[0] ?? "").lang ?? ""
  const hreflang = tags(html, "link").filter((tag) =>
    Boolean(attributes(tag).hreflang),
  ).length
  const favicon = Boolean(link(html, "icon") || link(html, "shortcut"))
  const missingOg = [
    !ogTitle && "og:title",
    !ogDescription && "og:description",
    !ogImage && "og:image",
  ].filter(Boolean)
  const hasDoctype = /^\s*<!doctype html>/i.test(html)
  const findings: AuditFinding[] = []

  findings.push({
    id: "status",
    label:
      input.status < 200 || input.status >= 300
        ? `Page returned HTTP ${input.status}`
        : "Successful HTTP response",
    tone: input.status >= 200 && input.status < 300 ? "pass" : "error",
    evidence: `HTTP ${input.status} · ${input.finalUrl}`,
    recommendation: "Serve the canonical page with a successful 2xx response.",
  })
  findings.push({
    id: "https",
    label:
      baseUrl.protocol !== "https:" ? "Page uses unencrypted HTTP" : "HTTPS",
    tone: baseUrl.protocol === "https:" ? "pass" : "error",
    evidence:
      baseUrl.protocol === "https:"
        ? "The final URL uses HTTPS."
        : input.finalUrl,
    recommendation: "Redirect HTTP to the canonical HTTPS URL.",
  })
  findings.push({
    id: "title",
    label: !title ? "Page title is missing" : "Page title",
    tone: title ? "pass" : "error",
    evidence: title || "No title element was found.",
    recommendation: "Add one descriptive title element.",
  })
  findings.push({
    id: "title-length",
    label:
      title.length > 60
        ? "Title is longer than suggested"
        : title && title.length < 30
          ? "Title is shorter than suggested"
          : "Title length",
    tone: !title
      ? "info"
      : title.length >= 30 && title.length <= 60
        ? "pass"
        : "warning",
    evidence: !title
      ? "Add a title before checking its length."
      : `${title.length} characters. Suggested range 30–60.`,
    recommendation:
      "Make the title concise and specific; search engines may still rewrite it.",
  })
  findings.push({
    id: "description",
    label: !description ? "Meta description is missing" : "Meta description",
    tone: description ? "pass" : "error",
    evidence: description || "No meta description was found.",
    recommendation:
      "Add a page-specific summary for search and sharing systems.",
  })
  findings.push({
    id: "description-length",
    label:
      description.length > 160
        ? "Meta description is longer than suggested"
        : description && description.length < 120
          ? "Meta description is shorter than suggested"
          : "Description length",
    tone: !description
      ? "info"
      : description.length >= 120 && description.length <= 160
        ? "pass"
        : "warning",
    evidence: !description
      ? "Add a description before checking its length."
      : `${description.length} characters. Suggested range 120–160.`,
    recommendation:
      description.length > 160
        ? `Trim about ${description.length - 160} characters. Keep the main benefit in the first sentence. This range is a suggestion.`
        : "Describe who the page helps and what they can do there.",
  })
  findings.push({
    id: "canonical",
    label: !canonical ? "No preferred URL is specified" : "Canonical URL",
    tone: canonical ? "pass" : "warning",
    evidence: canonical || "No canonical link was found.",
    recommendation:
      "Add a canonical link in the page head pointing to the URL you want indexed.",
  })
  findings.push({
    id: "indexing",
    label: noindex
      ? "Page asks search engines to exclude it"
      : "Indexing directive",
    tone: noindex ? "error" : "pass",
    evidence: robots
      ? `Meta robots: ${robots}`
      : "No meta robots directive in the initial HTML.",
    recommendation:
      "Remove noindex or none from the robots meta tag only if this page should appear in search.",
  })
  findings.push({
    id: "viewport",
    label: !viewport ? "Mobile viewport is missing" : "Mobile viewport",
    tone: viewport ? "pass" : "error",
    evidence: viewport || "Phones may show a zoomed-out desktop layout.",
    recommendation:
      "Set the viewport meta tag to width=device-width, initial-scale=1.",
  })
  findings.push({
    id: "charset",
    label: !charset
      ? "HTML doesn’t specify a character encoding"
      : "Character encoding",
    tone: charset ? "pass" : "warning",
    evidence: charset
      ? "A character encoding is declared."
      : "Special characters may display incorrectly if the server also omits the encoding.",
    recommendation: "Declare UTF-8 near the beginning of the document head.",
  })
  findings.push({
    id: "h1",
    label:
      h1.length !== 1
        ? h1.length
          ? `Page has ${h1.length} main headings`
          : "Main heading (H1) is missing"
        : "Primary heading",
    tone: h1.length === 1 ? "pass" : h1.length === 0 ? "error" : "warning",
    evidence: h1.length
      ? `${h1.length} H1 heading${h1.length === 1 ? "" : "s"}: ${h1.slice(0, 2).join(" | ")}`
      : "No non-empty <h1> in the initial HTML.",
    recommendation:
      h1.length > 1
        ? "Keep the page title as H1. Use H2 for major sections."
        : "Wrap the main page heading in an <h1> tag.",
  })
  findings.push({
    id: "heading-order",
    label: skippedHeading
      ? `Headings skip from H${previousLevel} to H${headingLevels[jump]}`
      : "Heading hierarchy",
    tone: !headingLevels.length ? "info" : skippedHeading ? "warning" : "pass",
    evidence: skippedHeading
      ? `Expected H${previousLevel + 1} after H${previousLevel} for a subsection.`
      : `${headingLevels.length} headings follow a non-skipping sequence.`,
    recommendation:
      "Adjust the heading tag to match the section depth. Use CSS for text size.",
  })
  findings.push({
    id: "content",
    label:
      words < 200
        ? words
          ? `Initial HTML contains only ${words} ${words === 1 ? "word" : "words"}`
          : "No readable text in the initial HTML"
        : "Substantive visible text",
    tone: words >= 200 ? "pass" : "warning",
    evidence:
      words < 200
        ? "The audit flags pages under 200 words for review."
        : `Approximately ${words.toLocaleString()} words in the initial HTML.`,
    recommendation:
      "Check that the HTML answers the visitor’s main question. Keep it short if it already does.",
  })
  findings.push({
    id: "links",
    label: !classifiedLinks.length
      ? "No crawlable links found"
      : "Crawlable links",
    tone: classifiedLinks.length ? "pass" : "warning",
    evidence: `${classifiedLinks.length} HTTP links: ${internal} internal and ${external} external.`,
    recommendation: "Link to a related page with an <a href> element.",
  })
  findings.push({
    id: "internal-links",
    label:
      classifiedLinks.length && !internal
        ? "All links lead to other sites"
        : "Internal linking",
    tone: !classifiedLinks.length ? "info" : internal ? "pass" : "warning",
    evidence:
      external && !internal
        ? `0 of ${external} links point to ${baseUrl.hostname}.`
        : `${internal} internal link${internal === 1 ? "" : "s"} found.`,
    recommendation: "Add useful links to related pages and next steps.",
  })
  findings.push({
    id: "image-alt",
    label: missingAlt
      ? `${missingAlt} ${missingAlt === 1 ? "image is" : "images are"} missing an alt attribute`
      : "Image alternatives",
    tone: !imageTags.length ? "info" : missingAlt === 0 ? "pass" : "error",
    evidence:
      (!missingAlt
        ? `${imageTags.length} images checked. None missing an alt attribute.`
        : "") +
      (missingAlt
        ? "Affected images: " +
          imageTags
            .map(attributes)
            .filter((img) => img.alt === undefined)
            .slice(0, 3)
            .map((img) => img.src?.slice(0, 120) || "(no src)")
            .join(", ")
        : ""),
    recommendation:
      "Add meaningful alt text or an empty alt attribute for decorative images.",
  })
  findings.push({
    id: "lazy-images",
    label:
      imageTags.length > 1 && !lazyImages
        ? `None of the ${imageTags.length} images use native lazy loading`
        : "Image lazy loading",
    tone: imageTags.length <= 1 ? "info" : lazyImages > 0 ? "pass" : "warning",
    evidence:
      !lazyImages && imageTags.length > 1
        ? "Offscreen images may start downloading before visitors scroll."
        : `${lazyImages} of ${imageTags.length} images declare lazy loading.`,
    recommendation:
      'Add loading="lazy" to offscreen images. Keep the main image eager.',
  })
  findings.push({
    id: "open-graph",
    label: missingOg.length
      ? "Social link previews lack Open Graph details"
      : "Open Graph basics",
    tone: ogTitle && ogDescription && ogImage ? "pass" : "warning",
    evidence: missingOg.length
      ? `Missing ${missingOg.join(", ")}`
      : "Title, description and image found.",
    recommendation:
      "Add the missing meta tags to the page head. Use an absolute URL for the image.",
  })
  findings.push({
    id: "twitter",
    label: !twitterCard ? "X link preview has no card type" : "X card metadata",
    tone: twitterCard ? "pass" : "warning",
    evidence: twitterCard || "No twitter:card value found.",
    recommendation: "Set twitter:card to summary or summary_large_image.",
  })
  findings.push({
    id: "schema",
    label: invalidSchema.length
      ? `Invalid JSON in structured data block${invalidSchema.length === 1 ? "" : "s"} ${invalidSchema.join(", ")}`
      : "JSON-LD syntax",
    tone: invalidSchema.length ? "error" : schemaTags.length ? "pass" : "info",
    evidence: !schemaTags.length
      ? "No JSON-LD scripts found. Add structured data only when it describes the page."
      : `${schemaTags.length - invalidSchema.length} of ${schemaTags.length} blocks parsed.` +
        (invalidSchema.length
          ? ` Invalid JSON in block ${invalidSchema.join(", ")}.`
          : " Schema properties were not validated."),
    recommendation:
      "Fix the JSON syntax in the identified scripts, then validate the structured data against its schema.",
  })
  findings.push({
    id: "language",
    label: !lang ? "Page language is missing" : "Document language",
    tone: lang ? "pass" : "warning",
    evidence: lang || "The html element has no lang attribute.",
    recommendation: 'Set lang on <html>, for example lang="en" for English.',
  })
  findings.push({
    id: "hreflang",
    label: "Language alternates",
    tone: hreflang ? "pass" : "info",
    evidence: hreflang
      ? `${hreflang} hreflang annotation${hreflang === 1 ? "" : "s"}.`
      : "No hreflang annotations found; this is fine for a single-language site.",
    recommendation:
      "Only add reciprocal hreflang when localized alternatives exist.",
  })
  findings.push({
    id: "doctype",
    label: !hasDoctype ? "HTML5 doctype is missing" : "HTML doctype",
    tone: hasDoctype ? "pass" : "warning",
    evidence: hasDoctype
      ? "HTML5 doctype found."
      : "HTML5 doctype not detected.",
    recommendation: "Begin the response with <!doctype html>.",
  })
  findings.push({
    id: "favicon",
    label: !favicon ? "No browser tab icon is linked" : "Site icon",
    tone: favicon ? "pass" : "warning",
    evidence: favicon
      ? "A favicon link was found."
      : "No favicon link was detected.",
    recommendation: 'Add a <link rel="icon"> tag pointing to your favicon.',
  })
  findings.push({
    id: "url-length",
    label:
      input.finalUrl.length > 100
        ? "URL exceeds 100 characters"
        : "Readable URL length",
    tone: input.finalUrl.length <= 100 ? "pass" : "warning",
    evidence: `${input.finalUrl.length} characters.`,
    measurement: {
      actual: `${input.finalUrl.length} characters`,
      target: "100 characters",
      ratio: Math.min(1, 100 / input.finalUrl.length),
    },
    recommendation:
      "Prefer concise, durable paths without unnecessary parameters.",
  })
  findings.push({
    id: "url-format",
    label: /[_\s]/.test(baseUrl.pathname)
      ? "URL uses underscores or spaces"
      : "URL formatting",
    tone: /[_\s]/.test(baseUrl.pathname) ? "warning" : "pass",
    evidence: /[_\s]/.test(baseUrl.pathname)
      ? baseUrl.pathname
      : "The path uses readable separators.",
    recommendation: "Use lowercase words separated by hyphens where practical.",
  })
  findings.push(
    measuredCheck("response-time", input.responseTimeMs),
    measuredCheck("html-size", input.sizeBytes),
  )
  if (input.robotsTxt)
    findings.push({
      id: "robots-txt",
      label: !input.robotsTxt.found
        ? "Couldn’t retrieve robots.txt"
        : "robots.txt",
      tone: input.robotsTxt.found ? "pass" : "warning",
      evidence: input.robotsTxt.found
        ? "A robots.txt file is publicly accessible."
        : `${baseUrl.origin}/robots.txt`,
      recommendation: "Publish a clear robots.txt file at the host root.",
    })
  if (input.robotsTxt)
    findings.push({
      id: "robots-sitemap",
      label:
        !input.robotsTxt.mentionsSitemap && !input.sitemap?.found
          ? "Couldn’t locate a sitemap"
          : "Sitemap discovery",
      tone:
        input.robotsTxt.mentionsSitemap || input.sitemap?.found
          ? "pass"
          : "warning",
      evidence: input.robotsTxt.mentionsSitemap
        ? "robots.txt references a sitemap."
        : input.sitemap?.found
          ? "A conventional /sitemap.xml file exists."
          : "No sitemap listed in robots.txt or found at /sitemap.xml.",
      recommendation:
        "Publish canonical URLs in an XML sitemap and reference it from robots.txt.",
    })

  const critical = findings.filter((f) => f.tone === "error").length
  const warnings = findings.filter((f) => f.tone === "warning").length
  const ceiling =
    noindex || input.status < 200 || input.status >= 300
      ? 49
      : critical
        ? 79
        : 100
  const score = Math.max(
    0,
    Math.min(ceiling, 100 - critical * 8 - warnings * 2),
  )
  findings.sort((a, b) => priority(a) - priority(b))
  return {
    requestedUrl: input.requestedUrl,
    finalUrl: input.finalUrl,
    status: input.status,
    responseTimeMs: input.responseTimeMs,
    sizeBytes: input.sizeBytes,
    score,
    title,
    description,
    canonical,
    h1,
    headings: headingLevels.length,
    words,
    links: { total: classifiedLinks.length, internal, external },
    images: { total: imageTags.length, missingAlt, lazy: lazyImages },
    findings,
    scannedAt: new Date().toISOString(),
  }
}

export const auditScoring =
  "Start at 100. Subtract 8 points per critical issue and 2 per warning. Critical issues cap the score at 79. A noindex or none directive or an unsuccessful HTTP status caps it at 49. Notes do not affect the score."

export const auditLabels = {
  error: "Critical",
  warning: "Warning",
  info: "Note",
  pass: "Passed",
}

function priority(f: AuditFinding) {
  if (f.tone === "error" && ["status", "indexing"].includes(f.id)) return -1
  return { error: 0, warning: 1, info: 2, pass: 3 }[f.tone]
}

function auditGroup(f: AuditFinding) {
  if (f.tone === "error") return "Fix first"
  if (f.tone === "pass") return "Passed checks"
  if (f.tone === "info") return "Notes"
  if (
    [
      "open-graph",
      "twitter",
      "schema",
      "favicon",
      "hreflang",
      "language",
    ].includes(f.id)
  )
    return "Sharing and languages"
  if (
    [
      "title-length",
      "description-length",
      "heading-order",
      "content",
      "links",
      "internal-links",
    ].includes(f.id)
  )
    return "Content and links"
  return "Technical checks"
}

export function groupedFindings(audit: SeoAuditResult) {
  const groups = new Map<string, AuditFinding[]>()
  for (const finding of audit.findings) {
    const key = auditGroup(finding)
    const group = groups.get(key) ?? []
    group.push(finding)
    groups.set(key, group)
  }
  return [...groups]
}

export function auditToMarkdown(audit: SeoAuditResult) {
  const lines = [
    `# SEO audit: ${audit.finalUrl}`,
    "",
    `Score: ${audit.score}/100`,
    `Scanned: ${audit.scannedAt}`,
    `HTTP ${audit.status} · ${audit.responseTimeMs} ms`,
    "",
    "## Findings",
    "",
  ]
  for (const [label, findings] of groupedFindings(audit)) {
    lines.push("### " + label, "")
    for (const finding of findings) {
      const mark =
        finding.tone === "info" ? "" : finding.tone === "pass" ? "[x] " : "[ ] "
      lines.push(
        `- ${mark}**${finding.label}** (${finding.tone}): ${finding.evidence}`,
      )
      if (
        (finding.tone === "warning" || finding.tone === "error") &&
        finding.recommendation
      )
        lines.push(`  - Recommended: ${finding.recommendation}`)
    }
    lines.push("")
  }
  lines.push("## Scoring", "", auditScoring)
  return lines.join("\n") + "\n"
}
