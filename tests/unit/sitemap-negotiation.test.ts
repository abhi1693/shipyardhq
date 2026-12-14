// @vitest-environment node
import { describe, expect, it, vi } from "vitest"
import { NextRequest, type NextFetchEvent } from "next/server"

vi.hoisted(async () => {
  const { AsyncLocalStorage } = await import("node:async_hooks")
  Object.assign(globalThis, { AsyncLocalStorage })
})
vi.mock("@/lib/dualmark", () => ({
  dualmarkConfig: {},
  DUALMARK_INTERNAL_NAMESPACE: "md",
}))
vi.mock("@clerk/nextjs/server", () => ({ clerkMiddleware: vi.fn() }))
vi.mock("@dualmark/nextjs", () => ({
  createDualmarkMiddleware: () => () =>
    new Response("Not Acceptable", { status: 406 }),
}))
import proxy from "../../proxy"

describe("crawler control file negotiation", () => {
  it.each([
    ["/robots.txt", "text/plain"],
    ["/sitemap.xml", "application/xml"],
    ["/sitemap-main.xml", "text/xml"],
    ["/sitemap-archives.xml", "application/xml"],
    ["/sitemap-tools.xml", "application/xml"],
    ["/sitemap-directories/1", "application/xml"],
    ["/sitemap-tags.xml", "application/xml"],
    ["/sitemap-tags-1.xml", "application/xml"],
    ["/sitemap-tags/1.xml", "application/xml"],
    ["/sitemap-tags/1", "application/xml"],
  ])("skips Markdown negotiation for %s", async (path, accept) => {
    for (const method of ["GET", "HEAD"]) {
      const req = new NextRequest(new URL(path, "https://shipyard.example"), {
        method,
        headers: { accept },
      })
      const response = await proxy(req, {} as NextFetchEvent)
      expect(response?.headers.get("x-middleware-next")).toBe("1")
    }
  })

  it("still negotiates ordinary pages", async () => {
    const req = new NextRequest("https://shipyard.example/browse", {
      headers: { accept: "application/xml" },
    })
    expect((await proxy(req, {} as NextFetchEvent))?.status).toBe(406)
  })
})
