import { beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"

const markdownMocks = vi.hoisted(() => ({
  renderProductMarkdownForPath: vi.fn(),
  renderDirectoryMarkdownForPath: vi.fn(),
}))

vi.mock("@/lib/server/productMarkdown", () => ({
  renderProductMarkdownForPath: markdownMocks.renderProductMarkdownForPath,
}))

vi.mock("@/lib/server/directoryMarkdown", () => ({
  renderDirectoryMarkdownForPath: markdownMocks.renderDirectoryMarkdownForPath,
}))

import { GET, HEAD } from "@/app/md/[...path]/route"
import { PRODUCT_MARKDOWN_CACHE_CONTROL } from "@/lib/public-cache"

describe("product markdown cache headers", () => {
  beforeEach(() => {
    markdownMocks.renderProductMarkdownForPath.mockReset()
    markdownMocks.renderDirectoryMarkdownForPath.mockReset()
  })

  it("does not cache plan-derived product markdown", async () => {
    markdownMocks.renderProductMarkdownForPath.mockResolvedValue(
      "# Example product\n",
    )

    const response = await GET(
      new NextRequest("https://shipyardhq.dev/md/products/example"),
      {
        params: Promise.resolve({ path: ["products", "example"] }),
      },
    )

    expect(response.status).toBe(200)
    expect(response.headers.get("cache-control")).toBe(
      PRODUCT_MARKDOWN_CACHE_CONTROL,
    )
  })

  it("serves published submission guides briefly and never caches an unpublished guide", async () => {
    const request = new NextRequest(
      "https://shipyardhq.dev/md/directories/shipyard-hq",
    )
    const context = {
      params: Promise.resolve({ path: ["directories", "shipyard-hq"] }),
    }
    markdownMocks.renderDirectoryMarkdownForPath.mockResolvedValueOnce(
      "# Shipyard HQ\n",
    )
    const response = await GET(request, context)
    expect(markdownMocks.renderDirectoryMarkdownForPath).toHaveBeenCalledWith(
      "/directories/shipyard-hq",
    )
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toMatch(/^text\/markdown/)
    expect(response.headers.get("cache-control")).toBe(
      "public, s-maxage=60, stale-while-revalidate=60",
    )
    expect(response.headers.get("x-robots-tag")).toBe("noindex")

    markdownMocks.renderDirectoryMarkdownForPath.mockResolvedValueOnce(null)
    const missing = await HEAD(request, context)
    expect(missing.status).toBe(404)
    expect(missing.headers.get("cache-control")).toBe("no-store")
    expect(missing.headers.get("x-robots-tag")).toBe("noindex")
    expect(missing.body).toBeNull()
  })
})
