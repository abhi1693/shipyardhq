import { describe, expect, it } from "vitest"

import {
  isDocumentRequest,
  resolveSitemapChunkRewritePath,
  shouldRunClerkMiddleware,
} from "@/lib/proxy-routing"

describe("proxy routing", () => {
  it.each([
    ["GET", { accept: "text/html" }, true],
    ["HEAD", { accept: "text/markdown" }, true],
    ["GET", { accept: "*/*", rsc: "1" }, false],
    ["GET", { accept: "text/x-component" }, false],
    ["POST", { accept: "text/x-component" }, false],
  ] as const)(
    "handles document negotiation for %s %j",
    (method, headers, expected) => {
      const request = new Request("https://shipyard.example/browse", {
        method,
        headers,
      })
      expect(isDocumentRequest(request)).toBe(expected)
    },
  )

  it("does not run Clerk middleware for public SEO pages", () => {
    expect(shouldRunClerkMiddleware("/")).toBe(false)
    expect(shouldRunClerkMiddleware("/products/savefbs")).toBe(false)
    expect(shouldRunClerkMiddleware("/categories/developer-tools")).toBe(false)
    expect(shouldRunClerkMiddleware("/alternatives/notion")).toBe(false)
  })

  it("keeps Clerk middleware on private, auth, and API paths", () => {
    expect(shouldRunClerkMiddleware("/member")).toBe(true)
    expect(shouldRunClerkMiddleware("/member/products")).toBe(true)
    expect(shouldRunClerkMiddleware("/login")).toBe(true)
    expect(shouldRunClerkMiddleware("/register")).toBe(true)
    expect(shouldRunClerkMiddleware("/verify-link")).toBe(true)
    expect(shouldRunClerkMiddleware("/auth/suspended")).toBe(true)
    expect(shouldRunClerkMiddleware("/api/billing/dodo/return")).toBe(true)
    expect(shouldRunClerkMiddleware("/api/products/savefbs/upvote")).toBe(true)
  })

  it("keeps public launch data and service callbacks independent of sessions", () => {
    for (const path of [
      "/api/billing/plan-grants/refresh",
      "/api/embed/products/shipyard-hq",
      "/api/homepage/feed",
      "/api/homepage/refresh",
      "/api/search/suggestions",
      "/api/webhooks/dodo",
    ]) {
      expect(shouldRunClerkMiddleware(path)).toBe(false)
      expect(shouldRunClerkMiddleware(path + "/")).toBe(false)
      expect(shouldRunClerkMiddleware(path + "/manage")).toBe(true)
    }
    expect(shouldRunClerkMiddleware("/api/embed/products")).toBe(true)
    expect(shouldRunClerkMiddleware("/api/search/suggestions-other")).toBe(true)
  })

  it("leaves the product listing endpoint to its own bearer authentication", () => {
    expect(shouldRunClerkMiddleware("/api/products")).toBe(false)
    expect(shouldRunClerkMiddleware("/api/products/")).toBe(false)
    expect(shouldRunClerkMiddleware("/api/products/autofill")).toBe(true)
    expect(shouldRunClerkMiddleware("/api/products/example/media")).toBe(true)
    expect(shouldRunClerkMiddleware("/api/products-other")).toBe(true)
  })

  it("rewrites sitemap chunk urls without Clerk middleware", () => {
    expect(resolveSitemapChunkRewritePath("/sitemap-products/2.xml")).toBe(
      "/sitemap-products/2",
    )
    expect(resolveSitemapChunkRewritePath("/sitemap-alternatives/3.xml")).toBe(
      "/sitemap-alternatives/3",
    )
    for (const family of [
      "products",
      "alternatives",
      "makers",
      "directories",
    ]) {
      expect(resolveSitemapChunkRewritePath(`/sitemap-${family}-1.xml`)).toBe(
        `/sitemap-${family}/1`,
      )
    }
    expect(resolveSitemapChunkRewritePath("/sitemap.xml")).toBeNull()
    expect(resolveSitemapChunkRewritePath("/sitemap-tags/4.xml")).toBeNull()
    expect(resolveSitemapChunkRewritePath("/sitemap-tags-1.xml")).toBeNull()
  })
})
