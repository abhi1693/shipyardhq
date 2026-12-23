import { expect, it } from "vitest"
import { analyzeSeoHtml } from "@/lib/tools/seo-audit"
import {
  comparisonSections,
  comparisonDownloads,
  comparisonHighlights,
} from "@/lib/tools/seo-comparison"

function page(path: string, title: string, content = "") {
  const url = "https://example.com/" + path
  return analyzeSeoHtml({
    requestedUrl: url,
    finalUrl: url,
    html: `<title>${title}</title><h1>Home</h1>${content}`,
    responseTimeMs: 202,
    status: 200,
    sizeBytes: 128000,
  })
}

it("maps all 28 page checks and preserves actual markup evidence", () => {
  const pages = [
    page("a", "Example", '<script type="application/ld+json">{}</script>'),
    page(
      "b",
      "Other",
      '<script type="application/ld+json">{bad}</script><img src="screenshot.jpg">',
    ),
  ]
  const rows = comparisonSections(pages).flatMap((section) => section.rows)
  expect(pages[0].findings).toHaveLength(28)
  expect(rows.map((row) => row.id)).toEqual(
    expect.arrayContaining(pages[0].findings.map((f) => f.id)),
  )
  expect(rows.find((r) => r.id === "schema")?.cells[1].value).toContain(
    "Invalid JSON",
  )
  expect(rows.find((r) => r.id === "schema")?.different).toBe(true)
  expect(rows.find((r) => r.id === "image-alt")?.cells[1].value).toContain(
    "screenshot.jpg",
  )
  expect(rows.find((r) => r.id === "status")?.different).toBe(false)
  expect(rows.find((r) => r.id === "h1")?.cells[0].value).toBe("Home")
  expect(
    comparisonHighlights(pages).some((p) => p.pages.length === 1 && p.critical),
  ).toBe(true)
})

it("does not mark identical measurements as differences", () => {
  const a = page("home", "Home")
  expect(
    comparisonSections([a, a])
      .flatMap((s) => s.rows)
      .every((r) => !r.different),
  ).toBe(true)
})

it("exports all pages in reference order and handles spreadsheet formulas and markdown punctuation", () => {
  const pages = [
    page("b", '=1+2, "quoted" | row'),
    page("a", "Other"),
    page("c", "Last"),
  ]
  const { csv, markdown } = comparisonDownloads(pages)
  expect(csv.split("\r\n")[0]).toBe(
    '"Section","Metric","https://example.com/b","https://example.com/a","https://example.com/c"',
  )
  expect(csv).toContain(`"'=1+2, ""quoted"" | row"`)
  expect(markdown).toContain("\\| row")
  expect(markdown).toContain("Subtract 8 points")
  for (const p of pages) expect(markdown).toContain(p.requestedUrl)
})
