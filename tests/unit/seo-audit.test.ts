import { describe, expect, it } from "vitest"

import { analyzeSeoHtml, auditToMarkdown } from "@/lib/tools/seo-audit"

const HEALTHY_HTML = `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>A useful, specific product page title for founders</title>
  <meta name="description" content="A specific page description that explains the audience, the product outcome, and enough useful detail to help a searcher decide whether to visit.">
  <link rel="canonical" href="https://example.com/product"><link rel="icon" href="/favicon.ico">
  <meta property="og:title" content="A useful product"><meta property="og:description" content="A useful description"><meta property="og:image" content="https://example.com/card.png">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Useful product"}</script>
</head><body><main><h1>A useful product for founders</h1><h2>How it works</h2>
  <p>${"Useful evidence explains the workflow and outcome. ".repeat(55)}</p>
  <a href="/pricing">Pricing</a><a href="https://example.org/source">Source</a>
  <img src="/hero.png" alt="Product dashboard showing launch analytics">
</main></body></html>`

describe("SEO HTML audit", () => {
  it("extracts transparent page metrics and passes healthy essentials", () => {
    const audit = analyzeSeoHtml({
      requestedUrl: "https://example.com/product",
      finalUrl: "https://example.com/product",
      status: 200,
      responseTimeMs: 180,
      sizeBytes: 18_000,
      html: HEALTHY_HTML,
      robotsTxt: { found: true, mentionsSitemap: true },
      sitemap: { found: true },
    })

    expect(audit.title).toContain("specific product")
    expect(audit.h1).toEqual(["A useful product for founders"])
    expect(audit.links).toEqual({ total: 2, internal: 1, external: 1 })
    expect(audit.images).toEqual({ total: 1, missingAlt: 0, lazy: 0 })
    expect(audit.score).toBeGreaterThan(85)
    expect(audit.findings.find((item) => item.id === "schema")?.tone).toBe(
      "pass",
    )
  })

  it("prioritizes missing crawl and accessibility essentials", () => {
    const audit = analyzeSeoHtml({
      requestedUrl: "http://example.com",
      finalUrl: "http://example.com",
      status: 404,
      responseTimeMs: 3000,
      sizeBytes: 700_000,
      html: "<html><body><img src='/missing.png'></body></html>",
    })

    const errors = audit.findings
      .filter((item) => item.tone === "error")
      .map((item) => item.id)
    expect(errors).toEqual(
      expect.arrayContaining([
        "status",
        "https",
        "title",
        "description",
        "viewport",
        "h1",
        "image-alt",
      ]),
    )
    expect(audit.score).toBeLessThan(60)
  })

  it("exports findings and recommendations as Markdown", () => {
    const audit = analyzeSeoHtml({
      requestedUrl: "https://example.com",
      finalUrl: "https://example.com",
      status: 200,
      responseTimeMs: 100,
      sizeBytes: 100,
      html: "<!doctype html><html lang='en'><body><h1>Example</h1></body></html>",
    })
    const markdown = auditToMarkdown(audit)
    expect(markdown).toContain("# SEO audit: https://example.com")
    expect(markdown).toContain("**Page title is missing** (error)")
    expect(markdown).toContain("Recommended:")
  })
})

describe("audit priorities", () => {
  function scan(html: string) {
    return analyzeSeoHtml({
      html,
      requestedUrl: "https://example.com/product",
      finalUrl: "https://example.com/product",
      status: 200,
      responseTimeMs: 100,
      sizeBytes: 4000,
      robotsTxt: { found: true, mentionsSitemap: true },
      sitemap: { found: true },
    })
  }
  it("does not penalize a single-language page or count sample markup inside scripts and comments", () => {
    const audit = scan(
      HEALTHY_HTML.replace('lang="en"', "lang=en").replace(
        "</head>",
        `<!-- <meta name="robots" content="noindex"> --><script>const x='<meta name="robots" content="none">'</script></head>`,
      ),
    )
    expect(audit.score).toBe(100)
    expect(audit.findings).toHaveLength(30)
    expect(audit.findings.find((f) => f.id === "hreflang")?.tone).toBe("info")
  })
  it.each(["noindex, follow", "NONE"])(
    "puts %s before other errors in the report and export",
    (directive) => {
      const audit = scan(
        HEALTHY_HTML.replace(/<title>.*?<\/title>/, "").replace(
          "</head>",
          `<meta name="robots" content="follow"><meta name=robots content="${directive}"></head>`,
        ),
      )
      expect(audit.score).toBe(49)
      expect(audit.findings[0]).toMatchObject({ id: "indexing", tone: "error" })
      const exportText = auditToMarkdown(audit)
      expect(
        exportText.indexOf("**Page asks search engines to exclude it**"),
      ).toBeLessThan(exportText.indexOf("**Page title is missing**"))
      expect(exportText).toContain("### Notes")
    },
  )
  it("identifies a broken script alongside valid JSON-LD", () => {
    const audit = scan(
      HEALTHY_HTML.replace(
        "</head>",
        '<script type = "application/ld+json">{broken}</script></head>',
      ),
    )
    expect(audit.score).toBe(79)
    expect(audit.findings[0]).toMatchObject({
      id: "schema",
      tone: "error",
      evidence: expect.stringContaining("block 2"),
    })
  })
  it("skips dependent checks when source elements are missing", () => {
    const audit = scan("<html></html>")
    for (const id of [
      "title-length",
      "description-length",
      "heading-order",
      "image-alt",
      "lazy-images",
      "internal-links",
    ]) {
      expect(audit.findings.find((f) => f.id === id)?.tone, id).toBe("info")
    }
  })
  it("deducts two points for a warning", () => {
    expect(
      scan(HEALTHY_HTML.replace(/<title>.*?<\/title>/, "<title>Short</title>"))
        .score,
    ).toBe(98)
  })
})

it.each([
  [200000, "pass"],
  [200001, "warning"],
  [307000, "warning"],
  [500000, "warning"],
  [500001, "error"],
] as const)(
  "keeps the HTML size boundary at %i bytes (%s)",
  (sizeBytes, tone) => {
    const result = analyzeSeoHtml({
      requestedUrl: "https://example.com",
      finalUrl: "https://example.com",
      status: 200,
      responseTimeMs: 1300,
      sizeBytes,
      html: HEALTHY_HTML,
    })
    const size = result.findings.find((f) => f.id === "html-size")!
    expect(size.tone).toBe(tone)
    if (sizeBytes === 307000) {
      expect(size.label).toBe("HTML size is 107 kB above the suggested max")
      expect(size.measurement).toEqual({
        actual: "307 kB",
        target: "200 kB",
        ratio: 200 / 307,
      })
      expect(auditToMarkdown(result)).toContain(size.label)
    }
    expect(result.findings.find((f) => f.id === "response-time")?.label).toBe(
      "Server response time is 300 ms above the suggested max",
    )
  },
)

it("gives every actionable check a diagnosis and a fix", () => {
  const url = "http://example.com/a_b" + "a".repeat(110)
  const run = (html: string) =>
    analyzeSeoHtml({
      requestedUrl: url,
      finalUrl: url,
      html,
      status: 404,
      responseTimeMs: 3000,
      sizeBytes: 600000,
      robotsTxt: { found: false, mentionsSitemap: false },
      sitemap: { found: false },
    })
  const empty = run("<html><body></body></html>")
  const partial =
    run(`<html><head><title>Foo</title><meta name="description" content="short">
    <meta name="robots" content="noindex"><meta property="og:title" content="Foo">
    <script type="application/ld+json">{bad}</script></head>
    <body><h1>Intro</h1><h3>Foo</h3><h1>Other</h1><img src="/a.png"><img src="/b.png">
    <a href="https://other.test/">link</a></body></html>`)
  const issues = [...empty.findings, ...partial.findings].filter(
    (f) => f.tone === "error" || f.tone === "warning",
  )
  expect(new Set(issues.map((f) => f.id)).size).toBe(29)
  const healthy = analyzeSeoHtml({
    requestedUrl: "https://example.com",
    finalUrl: "https://example.com",
    html: HEALTHY_HTML,
    status: 200,
    responseTimeMs: 100,
    sizeBytes: 4000,
    robotsTxt: { found: true, mentionsSitemap: true },
    sitemap: { found: true },
  })
  for (const f of issues) {
    expect(f.recommendation).toBeTruthy()
    expect(f.evidence).toBeTruthy()
    expect(f.label).not.toBe(
      healthy.findings.find((check) => check.id === f.id)?.label,
    )
  }
  const report = auditToMarkdown(partial)
  expect(report).toContain("Headings skip from H1 to H3")
  expect(report).toContain("Missing og:description, og:image")
  expect(report).toContain("/a.png")
  expect(report).not.toContain("Shipyard target")
})
