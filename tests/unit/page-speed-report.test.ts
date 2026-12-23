// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest"
import { POST } from "@/app/api/tools/page-speed/route"
import { fetchPublicHtml } from "@/lib/server/public-html"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/server/public-html", () => ({
  normalizePublicUrl: (url: string) => new URL(url),
  fetchPublicHtml: vi.fn(),
}))

const url = "https://example.com/"
function run(agenticBrowsing = false) {
  return POST(
    new Request("http://localhost/api/tools/page-speed", {
      method: "POST",
      body: JSON.stringify({
        url,
        strategy: "desktop",
        report: true,
        agenticBrowsing,
      }),
    }),
  )
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it("uses the server key and returns inline Lighthouse results", async () => {
  vi.stubEnv("GOOGLE_PAGESPEED_API_KEY", "test-only")
  const upstream = vi.fn(async () =>
    Response.json({
      lighthouseResult: {
        finalUrl: url,
        categories: {
          performance: { title: "Performance", score: 0.9 },
          accessibility: {
            title: "Accessibility",
            score: 0.85,
            auditRefs: [
              { id: "button-name", weight: 10 },
              { id: "manual", weight: 0 },
            ],
          },
        },
        audits: {
          "largest-contentful-paint": { numericValue: 1500, score: 0.97 },
          "button-name": {
            title: "Buttons need accessible names",
            score: 0,
            details: { items: [{ node: { selector: "button.icon" } }] },
          },
          "unused-javascript": {
            title: "Remove unused JavaScript",
            details: {
              overallSavingsMs: 350,
              items: [
                {
                  url: "https://cdn.example.com/bundle.js?token=test-only#ref",
                },
                { url: "https://cdn.example.com/bundle.js" },
                { url: "data:,test-only" },
              ],
            },
          },
          manual: { title: "Review manually", score: null },
        },
      },
    }),
  )
  vi.stubGlobal("fetch", upstream)
  const report = await (await run()).json()
  expect(upstream).toHaveBeenCalledWith(
    expect.objectContaining({ searchParams: expect.any(URLSearchParams) }),
    expect.anything(),
  )
  const target = vi.mocked(fetch).mock.calls[0][0] as URL
  expect(target.searchParams.get("key")).toBe("test-only")
  expect(target.searchParams.get("strategy")).toBe("desktop")
  expect(report.lighthouseResult.categories.performance.score).toBe(0.9)
  expect(target.searchParams.getAll("category")).not.toContain(
    "agentic-browsing",
  )
  expect(report.agenticAudits).toBeUndefined()
  expect(report.strategy).toBe("desktop")
  expect(report.lighthouseResult.audits["largest-contentful-paint"].score).toBe(
    0.97,
  )
  expect(
    report.lighthouseResult.audits["unused-javascript"].details.resources,
  ).toEqual(["cdn.example.com/bundle.js"])
  expect(report.findings).toEqual([
    {
      category: "accessibility",
      id: "button-name",
      title: "Buttons need accessible names",
      elements: ["button.icon"],
    },
  ])
  expect(JSON.stringify(report)).not.toContain("test-only")
})

it("returns measured HTML when Google exhausts its quota", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("", { status: 429 })),
  )
  vi.mocked(fetchPublicHtml).mockResolvedValue({
    requestedUrl: url,
    finalUrl: url,
    status: 200,
    responseTimeMs: 23,
    contentType: "text/html",
    body: "<p>Hi</p>",
    sizeBytes: 9,
  })
  const response = await run()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({
    delivery: { url, durationMs: 23, sizeBytes: 9, html: "<p>Hi</p>" },
  })
})

it("returns the referenced agentic checks, including unscored checks", async () => {
  const upstream = vi.fn(async () =>
    Response.json({
      lighthouseResult: {
        categories: {
          "agentic-browsing": {
            title: "Agentic Browsing",
            score: null,
            auditRefs: [
              { id: "agent-accessibility-tree", weight: 1 },
              { id: "webmcp-registered-tools", weight: 0 },
              { id: "internal", group: "hidden", weight: 0 },
            ],
          },
        },
        audits: {
          "agent-accessibility-tree": {
            title: "Accessibility tree",
            score: 0,
            scoreDisplayMode: "binary",
          },
          "webmcp-registered-tools": {
            title: "Registered tools",
            score: null,
            scoreDisplayMode: "notApplicable",
          },
        },
      },
    }),
  )
  vi.stubGlobal("fetch", upstream)
  const report = await (await run(true)).json()
  const endpoint = vi.mocked(fetch).mock.calls[0][0] as URL
  expect(endpoint.searchParams.getAll("category")).toContain("agentic-browsing")
  expect(report.agenticAudits).toEqual([
    {
      id: "agent-accessibility-tree",
      title: "Accessibility tree",
      score: 0,
      mode: "binary",
    },
    {
      id: "webmcp-registered-tools",
      title: "Registered tools",
      score: null,
      mode: "notApplicable",
    },
  ])
})
