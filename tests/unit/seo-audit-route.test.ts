// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest"
import { Response, fetch as fetchPublic } from "undici"
import { POST } from "@/app/api/tools/seo-audit/route"

vi.mock("server-only", () => ({}))
vi.mock("undici", async (importOriginal) => ({
  ...(await importOriginal<typeof import("undici")>()),
  fetch: vi.fn(),
}))

const home = "https://example.com/"
const missing = home + "tt"
const fetchMock = vi.mocked(fetchPublic)

async function scan(urls: string[], includeSiteFiles = false) {
  const response = await POST(
    new Request("http://localhost/api/tools/seo-audit", {
      method: "POST",
      body: JSON.stringify({ urls, includeSiteFiles }),
    }),
  )
  return (await response.json()).results
}

beforeEach(() => {
  fetchMock.mockReset()
})

it.each([404, 410, 403, 500])(
  "skips scoring and site-file checks after HTTP %i",
  async (status) => {
    fetchMock.mockResolvedValueOnce(
      new Response("Error page", {
        status,
        headers: { "Content-Type": "text/html" },
      }),
    )
    const [result] = await scan([missing], true)
    expect(result).toEqual({
      url: missing,
      error: expect.stringContaining(`HTTP ${status}`),
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  },
)

it("scores the working page and reports a redirect ending at a missing page", async () => {
  fetchMock.mockImplementation(async (url) => {
    if (String(url) === home)
      return new Response("<html><title>Home</title></html>", {
        headers: { "Content-Type": "text/html" },
      })
    if (String(url) === missing)
      return new Response(null, {
        status: 301,
        headers: { Location: "/removed" },
      })
    return new Response("Missing", {
      status: 404,
      headers: { "Content-Type": "text/plain" },
    })
  })
  const [valid, invalid] = await scan([home, missing])
  expect(valid.audit.status).toBe(200)
  expect(valid.audit.score).toEqual(expect.any(Number))
  expect(invalid).toEqual({ url: missing, error: "Page not found (HTTP 404)." })
})

it("isolates rejected URLs in bulk mode and skips host files even for one valid URL", async () => {
  fetchMock.mockResolvedValueOnce(
    new Response("<html><title>Home</title></html>", {
      headers: { "Content-Type": "text/html" },
    }),
  )
  const response = await POST(
    new Request("http://localhost/api/tools/seo-audit", {
      method: "POST",
      body: JSON.stringify({
        bulk: true,
        urls: [home, "not a url"],
        includeSiteFiles: true,
      }),
    }),
  )
  const { results } = await response.json()
  expect(results).toHaveLength(2)
  expect(results[0].audit.findings).toHaveLength(28)
  expect(results[1].error).toBeTruthy()
  expect(fetchMock).toHaveBeenCalledTimes(1)
})
