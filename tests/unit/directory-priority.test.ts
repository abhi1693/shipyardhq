import { expect, it, vi } from "vitest"
import { getDirectoryProducts } from "@/lib/server/search/directory-placement"
import { getSearchPlacements } from "@/lib/server/commerce/delivery"
import { parseBrowseSearchParams } from "@/lib/browse/filters"
import { isBrowseSort } from "@/lib/browse/sort"
import { updateBrowsePath } from "@/lib/browse/seo"
vi.mock("server-only", () => ({}))
vi.mock("@/lib/prisma", () => ({ default: {} }))
vi.mock("next/server", () => ({ connection: async () => {} }))
vi.mock("@/lib/server/commerce/delivery", () => ({
  getSearchPlacements: vi.fn(),
}))
const ad = {
  slug: "beacon",
  name: "Beacon",
  tagline: "Monitor uptime",
  keywords: ["alert"],
  id: "campaign",
  token: "ticket",
  endsAt: Date.now() + 60000,
}
const { readPage } = vi.hoisted(() => ({ readPage: vi.fn() }))
vi.mock("@/actions/public/browse/actions", () => ({
  getBrowseProducts: readPage,
}))
it("keeps tickets outside the product cache and only labels the first page", async () => {
  vi.mocked(getSearchPlacements).mockResolvedValue([ad])
  readPage.mockImplementation(async (_, slugs) => ({
    products: [],
    prioritySlug: slugs[0],
  }))
  await getDirectoryProducts({})
  expect(getSearchPlacements).not.toHaveBeenCalled()
  const opts = { query: "uptime" }
  expect((await getDirectoryProducts(opts)).priority).toEqual({
    slug: ad.slug,
    id: ad.id,
    token: ad.token,
    endsAt: ad.endsAt,
  })
  expect(readPage).toHaveBeenLastCalledWith(opts, ["beacon"])
  expect(
    (await getDirectoryProducts({ ...opts, page: 2 })).priority,
  ).toBeUndefined()
  expect(
    (await getDirectoryProducts({ query: "#uptime" })).priority,
  ).toBeUndefined()
  expect(
    (await getDirectoryProducts({ query: "#alert" })).priority,
  ).toMatchObject({ slug: "beacon" })
  vi.mocked(getSearchPlacements).mockResolvedValueOnce([
    { ...ad, endsAt: Date.now() - 1 },
  ])
  expect((await getDirectoryProducts(opts)).priority).toBeUndefined()
  vi.mocked(getSearchPlacements).mockRejectedValueOnce(new Error("offline"))
  expect((await getDirectoryProducts(opts)).priority).toBeUndefined()
  expect(readPage).toHaveBeenLastCalledWith(opts, [])
})
it("only accepts the four supported Browse sorts", () => {
  expect(["new", "votes", "az", "relevance"].every(isBrowseSort)).toBe(true)
  expect(isBrowseSort("trending")).toBe(false)
  expect(parseBrowseSearchParams({ sort: "trending" }).sort).toBe("new")
})
it("keeps cents and resets pagination when removing a facet", () => {
  expect(
    parseBrowseSearchParams({ minPrice: "0.29", maxPrice: "9.99" }),
  ).toMatchObject({ minPrice: 0.29, maxPrice: 9.99 })
  expect(
    updateBrowsePath("/browse?verified=true&q=tools&maxPrice=9.99&page=2", {
      verified: null,
      page: null,
    }),
  ).toBe("/browse?maxPrice=9.99&q=tools")
})
