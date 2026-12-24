// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import { contrastRatio } from "@/lib/tools/launch-copy"
import { buildCampaignUrl } from "@/lib/tools/campaign-url"
import { sourceUtilities } from "@/lib/tools/source-utilities"
import {
  redirectMap,
  searchConsoleSummary,
  sitemapDiff,
} from "@/lib/tools/search-exports"

describe("local SEO tools", () => {
  it("treats empty social tag values as missing while flagging duplicates", async () => {
    const inspect = sourceUtilities["social-meta-inspector"].run
    const empty = await inspect(
      '<meta property="og:title" content=" "><meta property="og:description" content=""><meta property="og:image" content=""><meta property="og:url" content=""><meta name="twitter:card" content=""><meta property="og:title" content="Second">',
      "",
    )
    expect(empty).toContain(
      "Missing: og:description, og:image, og:url, twitter:card",
    )
    expect(empty).toContain("og:title = Second (repeated)")
    expect(empty).not.toContain("All core fields present.")

    const complete = await inspect(
      '<meta property="og:title" content="Product"><meta property="og:description" content="A useful product"><meta property="og:image" content="https://example.com/card.png"><meta property="og:url" content="https://example.com/"><meta name="twitter:card" content="summary">',
      "",
    )
    expect(complete).toContain("All core fields present.")
  })
  it("preserves the encoding, order and fragment of non-tracking parameters", async () => {
    const url =
      "https://example.com/?signed=a%20b&UTM_Source=x&flag&key=1&key=2#plans"
    expect(await sourceUtilities["tracking-url-cleaner"].run(url, "")).toBe(
      "https://example.com/?signed=a%20b&flag&key=1&key=2#plans",
    )
  })
  it("keeps untouched query bytes and existing optional UTM values", () => {
    const result = buildCampaignUrl(
      "https://example.com/path?sig=a%20b&flag&utm_term=existing&key=1&key=2#part",
      {
        source: "Newsletter",
        medium: "Email",
        campaign: "Launch Test",
        term: "",
        content: "",
      },
    )
    expect(result).toBe(
      "https://example.com/path?sig=a%20b&flag&utm_term=existing&key=1&key=2&utm_source=newsletter&utm_medium=email&utm_campaign=launch_test#part",
    )
    expect(
      buildCampaignUrl("https://example.com/?", {
        source: "news",
        medium: "email",
        campaign: "launch",
        term: "",
        content: "",
      }),
    ).toBe(
      "https://example.com/?utm_source=news&utm_medium=email&utm_campaign=launch",
    )
  })
  it("replaces only the selected UTM pair and rejects URL credentials", () => {
    expect(
      buildCampaignUrl(
        "https://example.com/?sig=a%20b&utm_source=old&flag&utm_source=duplicate#part",
        {
          source: "New Source",
          medium: "email",
          campaign: "launch",
          term: "",
          content: "",
        },
      ),
    ).toBe(
      "https://example.com/?sig=a%20b&utm_source=new_source&flag&utm_medium=email&utm_campaign=launch#part",
    )
    expect(() =>
      buildCampaignUrl("https://user:secret@example.com/", {
        source: "news",
        medium: "email",
        campaign: "launch",
        term: "",
        content: "",
      }),
    ).toThrow("without embedded credentials")
  })
  it("removes current click IDs without changing retained parameters", async () => {
    const clean = sourceUtilities["tracking-url-cleaner"].run
    expect(
      await clean(
        "https://example.com/?signed=a%20b&gbraid=x&wbraid=y&gclid=z&plan=team#pricing",
        "",
      ),
    ).toBe("https://example.com/?signed=a%20b&plan=team#pricing")
    expect(() =>
      clean("https://user:secret@example.com/?utm_source=news", ""),
    ).toThrow("without embedded credentials")
  })
  it("distinguishes absent and empty alt attributes without loading embedded content", async () => {
    const output = await sourceUtilities["image-alt-text-checker"].run(
      '<img src="/a"><img src="/b" alt=""><img src="/c" alt="Calendar">',
      "",
    )
    expect(output).toBe(
      "/a · Missing alt\n/b · Empty alt (review context)\n/c · Calendar",
    )
  })
  it("reports a published page without schema as a completed check", async () => {
    expect(
      await sourceUtilities["json-ld-inspector"].run(
        "<html><title>Product</title></html>",
        "",
      ),
    ).toContain("No JSON-LD")
  })
  it("parses fenced examples and repeated headings as Markdown", async () => {
    const input = "## Install\n~~~md\n## Ignore\n~~~\n## Install"
    expect(
      await sourceUtilities["markdown-table-of-contents"].run(input, ""),
    ).toBe("- [Install](#install)\n- [Install](#install-1)")
  })
  it("reports sitemap entries and syntax failures separately", async () => {
    const input =
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://example.com/a</loc></url><url><loc>https://example.com/a</loc></url></urlset>'
    expect(
      await sourceUtilities["xml-sitemap-checker"].run(input, ""),
    ).toContain("Duplicate:")
    expect(() =>
      sourceUtilities["xml-sitemap-checker"].run("<urlset>", ""),
    ).toThrow()
    expect(sitemapDiff(input, input.replaceAll("/a<", "/b<"))).toContain(
      "1 added · 1 removed",
    )
  })
  it("computes weighted CTR from quoted search export fields", () => {
    expect(
      searchConsoleSummary(
        'Top queries,Clicks,Impressions\r\n"calendar, best",9,100\r\nbooking,1,900',
      ),
    ).toContain("1.00% weighted CTR")
  })
  it("uses singular count labels and rejects totals beyond safe integers", () => {
    expect(
      searchConsoleSummary("Top queries,Clicks,Impressions\none,1,1"),
    ).toContain("1 row · 1 click · 1 impression · 100.00% weighted CTR")
    expect(() =>
      searchConsoleSummary(
        "Top queries,Clicks,Impressions\na,9007199254740991,9007199254740991\nb,1,1",
      ),
    ).toThrow("totals exceed")
  })
  it("catches loops and distinguishes direct redirects from chains", () => {
    const output = redirectMap(
      "https://a.test/ https://b.test/\nhttps://b.test/ https://c.test/\nhttps://c.test/loop https://c.test/loop",
    )
    expect(output).toContain("2 redirects")
    expect(output).toContain("direct")
    expect(output).toContain("loop detected")
  })
})

it("compares opaque color pairs with full precision at the WCAG cutoff", () => {
  expect(contrastRatio("#000", "fff")).toBe(21)
  expect(contrastRatio("#777777", "#fff")).toBeLessThan(4.5)
  expect(contrastRatio("ffff", "333")).toBeNull()
})
it("preserves Markdown indentation and displays embedded HTML as text", async () => {
  const result = await sourceUtilities["markdown-to-html"].run(
    "    example\n\n<strong>copy</strong>",
    "",
  )
  expect(result).toContain("<pre><code>example")
  expect(result).toContain("&lt;strong&gt;copy")
})
it("decodes a single layer and reports invisible characters by code point column", async () => {
  const codec = sourceUtilities["html-entity-converter"]
  expect(await codec.run("&#x26; &amp;amp;", "Decode")).toBe("& &amp;")
  expect(await codec.run(" < > ", "Encode")).toBe(" &lt; &gt; ")
  const report = await sourceUtilities["invisible-character-checker"].run(
    "🚀\u200bLaunch\r\nDemo\u200b",
    "",
  )
  expect(report).toContain("2 found · Line:column 1:2, 2:5")
})
