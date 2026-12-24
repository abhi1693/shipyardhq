// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import {
  disavowLimitError,
  parseDisavowEntries,
  publicPageUrl,
} from "@/lib/tools/crawling-validation"
import { validateRedirectPairs } from "@/lib/tools/redirect-validation"
import { parseSitemapUrls } from "@/lib/tools/generators"
import { sourceUtilities } from "@/lib/tools/source-utilities"

describe("crawling and URL export boundaries", () => {
  it("refuses to widen a path-specific disavow into a domain rule", () => {
    expect(parseDisavowEntries("domain:spam.example/en/")).toEqual({
      valid: [],
      invalid: ["domain:spam.example/en/"],
    })
    expect(parseDisavowEntries("domain:spam.example").valid).toEqual([
      "domain:spam.example",
    ])
  })

  it("checks disavow upload constraints", () => {
    expect(
      parseDisavowEntries(`https://example.com/${"a".repeat(2049)}`).invalid,
    ).toHaveLength(1)
    expect(disavowLimitError("a".repeat(2_000_001))).toContain("2 MB")
    expect(disavowLimitError("x\n".repeat(100_001))).toContain("100,000")
  })

  it("rejects unsafe page URLs and sitemap candidates", () => {
    expect(() => publicPageUrl("https://user:secret@example.com/")).toThrow()
    expect(() => publicPageUrl("https://example.com/#a")).toThrow()
    expect(
      parseSitemapUrls(
        "https://user:secret@example.com/a\nhttps://example.com/a#x",
      ).valid,
    ).toHaveLength(0)
  })

  it("detects redirect cycles, duplicate sources and query-matched sources", () => {
    expect(
      validateRedirectPairs([
        { source: "/a", destination: "/b" },
        { source: "/b", destination: "/a" },
      ]).errors,
    ).toContain(
      "/a points to another source (/b); resolve the chain or cycle before exporting.",
    )
    expect(
      validateRedirectPairs([
        { source: "/a", destination: "/b" },
        { source: "/a", destination: "/c" },
      ]).errors.join(" "),
    ).toContain("Duplicate source")
    expect(
      validateRedirectPairs([
        { source: "/a?x=1", destination: "/b" },
      ]).errors.join(" "),
    ).toContain("query strings")
    expect(
      validateRedirectPairs([{ source: "/a", destination: "/a/" }]).errors.join(
        " ",
      ),
    ).toContain("point to itself")
    expect(
      validateRedirectPairs([
        { source: "https://example.com/a", destination: "/b" },
      ]).errors.join(" "),
    ).toContain("source path only")
  })

  it("rejects credentials in a canonical tag and mixed-host sitemap locations", async () => {
    expect(() =>
      sourceUtilities["canonical-tag-generator"].run(
        "https://alice:secret@example.com/",
        "",
      ),
    ).toThrow("credentials")
    const xml =
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://other.test/a</loc></url></urlset>'
    expect(
      await sourceUtilities["xml-sitemap-checker"].run(
        xml,
        "",
        "https://example.com/sitemap.xml",
      ),
    ).toContain("different host")
  })
})
