// @vitest-environment node
import { expect, it, vi } from "vitest"
import {
  overviewLink,
  productOverview,
} from "@/lib/server/productEditorialSource"
const fetchResource = vi.hoisted(() => vi.fn())
vi.mock("@/lib/server/public-html", () => ({
  fetchPublicResource: fetchResource,
}))
const base = new URL("https://example.com/")
it("uses one linked product overview and ignores scripts and unrelated domains", () => {
  const html =
    '<a href="https://another.example/features">Other</a><script><a href="/features"></a></script><a href="/about">About</a><a href="/how-it-works">How</a>'
  expect(overviewLink(html, base)?.pathname).toBe("/how-it-works")
  expect(
    overviewLink('<a href="/about?preview=true">Preview</a>', base),
  ).toBeUndefined()
})
it("reads a linked first-party guide without publishing crawler instructions", async () => {
  fetchResource.mockResolvedValueOnce({
    finalUrl: "https://example.com/llms.txt",
    body: "News previews link to publishers.\nSitemap index for crawlers.\nFeed supports cursor pagination.",
  })
  expect(
    await productOverview(
      '<link rel="alternate" href="/llms.txt">',
      base,
      new AbortController().signal,
    ),
  ).toBe("News previews link to publishers.")
})
it("discards unrelated redirects and treats an unavailable overview as optional", async () => {
  fetchResource
    .mockResolvedValueOnce({
      finalUrl: "https://another.example/about",
      body: "unrelated",
    })
    .mockRejectedValueOnce(new Error("Timeout"))
  for (let i = 0; i < 2; i++)
    expect(
      await productOverview(
        '<a href="/about">About</a>',
        base,
        new AbortController().signal,
      ),
    ).toBe("")
})

it("keeps retired Shipyard features and comparison boilerplate out of the evidence", async () => {
  fetchResource.mockResolvedValueOnce({
    finalUrl: "https://shipyardhq.dev/about",
    body: "<main><p>Browse use-case pages</p><p>Benefits vary by platform.</p><p>Track listing visits.</p></main>",
  })
  expect(
    await productOverview(
      '<a href="/about">About</a>',
      new URL("https://shipyardhq.dev"),
      new AbortController().signal,
    ),
  ).toBe("Track listing visits.")
})
