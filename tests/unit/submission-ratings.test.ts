// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest"
import { lookupDomainRating } from "@/lib/directories/ahrefs"

const wait = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
vi.mock("node:timers/promises", () => ({ setTimeout: wait }))
afterEach(() => vi.unstubAllGlobals())

it("requests the free DR3 endpoint using a server header and preserves a score of zero", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(Response.json({ domain_rating: { domain_rating: 0 } }))
  vi.stubGlobal("fetch", fetch)
  await expect(
    lookupDomainRating("catalog.example.org", "test-only"),
  ).resolves.toBe(0)
  const [url, options] = fetch.mock.calls[0]
  expect(String(url)).toBe(
    "https://api.ahrefs.com/v3/public/domain-rating-free?target=catalog.example.org&version=dr3&output=json",
  )
  expect(options.headers.Authorization).toBe("Bearer test-only")
  expect(options.redirect).toBe("error")
  expect(options.signal).toBeInstanceOf(AbortSignal)
})
it("honors Retry-After, retries server errors and returns the eventual measurement", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(null, { status: 429, headers: { "Retry-After": "3" } }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(
      Response.json({ domain_rating: { domain_rating: 51.7 } }),
    )
  vi.stubGlobal("fetch", fetch)
  await expect(lookupDomainRating("catalog.example.org", "test")).resolves.toBe(
    51.7,
  )
  expect(wait.mock.calls).toEqual([[3000], [2000]])
  expect(fetch).toHaveBeenCalledTimes(3)
})
it.each([401, 403, 429])(
  "stops the batch on HTTP %d without leaking upstream data",
  async (status) => {
    const fetch = vi.fn().mockResolvedValue(
      new Response("private upstream details", {
        status,
        headers: { "Retry-After": "3600" },
      }),
    )
    vi.stubGlobal("fetch", fetch)
    await expect(
      lookupDomainRating("example.org", "private"),
    ).rejects.toMatchObject({
      message: "Ahrefs HTTP " + status,
      stopBatch: true,
    })
    expect(fetch).toHaveBeenCalledTimes(1)
  },
)
it.each([-1, 101, null, "79", {}])(
  "rejects malformed or out of range scores (%j)",
  async (rating) => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        Response.json({ domain_rating: { domain_rating: rating } }),
      )
    vi.stubGlobal("fetch", fetch)
    await expect(lookupDomainRating("example.org", "private")).rejects.toThrow(
      "Unexpected rating response",
    )
    expect(fetch).toHaveBeenCalledTimes(1)
  },
)
it("bounds transient request failures", async () => {
  const fetch = vi
    .fn()
    .mockRejectedValue(new TypeError("private upstream details"))
  vi.stubGlobal("fetch", fetch)
  await expect(lookupDomainRating("example.org", "test")).rejects.toThrow(
    "Ahrefs request failed",
  )
  expect(fetch).toHaveBeenCalledTimes(3)
})
