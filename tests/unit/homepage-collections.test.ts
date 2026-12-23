import { expect, it, vi } from "vitest"
import { getDiscoveryCollections } from "@/lib/server/homepage/collections"

const findMany = vi.hoisted(() => vi.fn())
vi.mock("@/lib/prisma", () => ({ default: { product: { findMany } } }))
vi.mock("@/lib/cache", () => ({
  applyCache: vi.fn(),
  TAGS: {},
  DEFAULT_TTL: {},
}))

it("excludes visible launches and fills type collections without repeating free tools", async () => {
  const free = { slug: "free" }
  const others = ["a", "b", "c", "d", "e"].map((slug) => ({ slug }))
  findMany
    .mockResolvedValueOnce([free])
    .mockResolvedValueOnce([free, ...others])
    .mockResolvedValueOnce([])
  const groups = await getDiscoveryCollections(["visible"])
  expect(groups.map((group) => group.products.map((p) => p.slug))).toEqual([
    ["free"],
    ["a", "b", "c", "d"],
  ])
  for (const [query] of findMany.mock.calls) {
    expect(query.where.AND).toEqual([
      { status: "published" },
      expect.objectContaining({ slug: { notIn: ["visible"] } }),
    ])
  }
})
it("omits empty shelves", async () => {
  findMany.mockResolvedValue([])
  expect(await getDiscoveryCollections([])).toEqual([])
})
