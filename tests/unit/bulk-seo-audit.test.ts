import { expect, it } from "vitest"
import { parseBatch, batchSummary } from "@/lib/tools/bulk-seo-audit"
import { analyzeSeoHtml } from "@/lib/tools/seo-audit"

it("deduplicates fragments and default ports but preserves distinct queries", () => {
  expect(
    parseBatch(
      "example.com\nHTTPS://EXAMPLE.COM:443/#section\nexample.com/?page=1\n\nftp://example.com/\nhttps://user@example.com/",
    ),
  ).toEqual({
    urls: ["https://example.com/", "https://example.com/?page=1"],
    duplicates: [2],
    invalid: [5, 6],
  })
})

it("keeps measurements, severity and different corrective actions in a grouped report", () => {
  const results = [250000, 600000].map((sizeBytes, index) => {
    const url = "https://example.com/" + index
    const html = index
      ? "<h1>First</h1><h1>Second</h1><title>Short</title>"
      : "<title>" + "Long ".repeat(20) + "</title>"
    return {
      url,
      audit: analyzeSeoHtml({
        html,
        sizeBytes,
        requestedUrl: url,
        finalUrl: url,
        status: 200,
        responseTimeMs: 200,
      }),
    }
  })
  const { issues, markdown, rows } = batchSummary([
    ...results,
    { url: "https://example.org/", error: "Timeout" },
  ])
  const size = issues.find((group) => group.title.includes("suggested size"))!
  expect(size.mixed).toBe(true)
  expect(size.pages).toEqual([
    {
      url: results[1].url,
      tone: "error",
      detail: expect.stringContaining("600 kB"),
    },
    {
      url: results[0].url,
      tone: "warning",
      detail: expect.stringContaining("250 kB"),
    },
  ])
  expect(
    issues.filter((group) => group.title.startsWith("Title is")),
  ).toHaveLength(2)
  expect(
    issues.find((group) => group.title === "Main heading (H1) is missing")
      ?.pages,
  ).toHaveLength(1)
  expect(
    issues.find((group) => group.title === "Mobile viewport is missing")
      ?.sharedDetail,
  ).toBeTruthy()
  expect(rows[0].filename).not.toEqual(rows[1].filename)
  expect(markdown).toContain("Timeout")
  for (const { url } of results) expect(markdown).toContain(url)
})
