import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const db = vi.hoisted(() => ({
  resolveTag: vi.fn(),
  category: { findUnique: vi.fn() },
  product: { count: vi.fn(), findMany: vi.fn() },
  getPriorityPlacementPlanIds: vi.fn<() => Promise<string[]>>(),
}))
vi.mock("@/actions/public/tags/actions", () => ({
  getKeywordTagBySlug: db.resolveTag,
}))
vi.mock("@/lib/prisma", () => ({ default: db }))
vi.mock("@/lib/cache", () => ({
  applyCache: vi.fn(),
  DEFAULT_TTL: { medium: 60 },
  TAGS: {
    products: "products",
    categories: "categories",
    planFeature: () => "plans",
  },
}))
vi.mock("@/lib/products/priority-plans", () => ({
  getPriorityPlacementPlanIds: db.getPriorityPlacementPlanIds,
  buildPriorityPlanFilter: () => ({ planId: "preferred" }),
  buildRegularPlanFilter: () => ({ NOT: { planId: "preferred" } }),
}))
vi.mock("@/lib/products/leaderboard-scores", () => ({
  getCurrentScoreMap: async () => new Map(),
}))
vi.mock("@/lib/products/selects", () => ({
  productCardSelect: {},
  mapProductCardRecordToBase: (record: unknown) => record,
}))

import { getBrowseProducts } from "@/actions/public/browse/actions"

const fixtures = [
  { id: "primary-a", status: "published", categoryId: "a", categories: [] },
  {
    id: "secondary-a",
    status: "published",
    categoryId: "c",
    categories: [{ categoryId: "a" }],
  },
  { id: "primary-b", status: "published", categoryId: "b", categories: [] },
  { id: "draft-a", status: "draft", categoryId: "a", categories: [] },
]

type Where = {
  AND?: Where[]
  OR?: Where[]
  status?: string
  categoryId?: { in: string[] }
  categories?: { some: { categoryId: { in: string[] } } }
}
function matches(product: (typeof fixtures)[number], where: Where): boolean {
  return (
    (!where.AND || where.AND.every((clause) => matches(product, clause))) &&
    (!where.OR || where.OR.some((clause) => matches(product, clause))) &&
    (!where.status || product.status === where.status) &&
    (!where.categoryId || where.categoryId.in.includes(product.categoryId)) &&
    (!where.categories ||
      product.categories.some((category) =>
        where.categories!.some.categoryId.in.includes(category.categoryId),
      ))
  )
}

describe("browse category filtering", () => {
  afterEach(() => vi.unstubAllGlobals())
  beforeEach(() => {
    db.getPriorityPlacementPlanIds.mockResolvedValue([])
    db.category.findUnique.mockImplementation(async ({ where }) =>
      ["a", "b"].includes(where.slug) ? { id: where.slug } : null,
    )
    db.product.count.mockImplementation(
      async ({ where }) =>
        fixtures.filter((product) => matches(product, where)).length,
    )
    db.product.findMany.mockImplementation(async ({ where, skip, take }) =>
      fixtures
        .filter((product) => matches(product, where))
        .slice(skip, skip + take),
    )
  })

  it("narrows to a category and includes primary and secondary assignments", async () => {
    const result = await getBrowseProducts({
      categorySlug: "a",
    })
    expect(result.products.map((product) => product.id)).toEqual([
      "primary-a",
      "secondary-a",
    ])
    expect(result.total).toBe(2)
  })

  it("applies the resolved legacy tag and both verification flags to the product query", async () => {
    db.resolveTag.mockResolvedValue({ keyword: "automation" })
    await getBrowseProducts({
      tagSlug: "automation-123456",
      backlinkVerified: true,
      verified: true,
    })
    expect(db.resolveTag).toHaveBeenCalledWith("automation-123456")
    expect(db.product.count).toHaveBeenCalledWith({
      where: {
        AND: [
          { status: "published" },
          {
            keywordIndex: {
              some: { keyword: "automation", productStatus: "published" },
            },
            verification: {
              is: { isVerified: true, backlinkIsVerified: true },
            },
          },
        ],
      },
    })
  })

  it("does not show the general directory when a tag is missing", async () => {
    db.resolveTag.mockResolvedValue(null)
    expect(await getBrowseProducts({ tagSlug: "missing" })).toEqual({
      products: [],
      total: 0,
      hasMore: false,
    })
    expect(db.product.findMany).not.toHaveBeenCalled()
  })

  it("returns consecutive non-overlapping pages for a filter", async () => {
    const page = { categorySlug: "a", pageSize: 1 }
    expect(
      (await getBrowseProducts({ ...page, page: 1 })).products.map((p) => p.id),
    ).toEqual(["primary-a"])
    expect(
      (await getBrowseProducts({ ...page, page: 2 })).products.map((p) => p.id),
    ).toEqual(["secondary-a"])
    expect(await getBrowseProducts({ ...page, page: 3 })).toEqual({
      products: [],
      total: 2,
      hasMore: false,
    })
  })

  it("keeps category-only filtering", async () => {
    expect(
      (await getBrowseProducts({ categorySlug: "b" })).products.map(
        (product) => product.id,
      ),
    ).toEqual(["primary-b"])
  })

  it("applies the category to both indexed product matches and local search matches", async () => {
    const chunk = (path: string, title: string) => ({
      item: { key: `https://shipyardhq.dev/${path}`, metadata: { title } },
    })
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          success: true,
          result: {
            chunks: [
              chunk("products/prism", "Screen recorder"),
              chunk("products/unrelated", "Note taking"),
              chunk("categories/recorders", "Screen recorder"),
            ],
          },
        }),
      ),
    )
    await getBrowseProducts({
      query: "screen recorder",
      categorySlug: "a",
      sort: "az",
    })
    expect(db.product.count).toHaveBeenLastCalledWith({
      where: {
        AND: [
          { status: "published" },
          expect.objectContaining({
            AND: [
              expect.objectContaining({
                OR: expect.arrayContaining([{ categoryId: { in: ["a"] } }]),
              }),
            ],
            OR: expect.arrayContaining([
              { slug: { in: ["prism"] } },
              { name: { contains: "screen recorder", mode: "insensitive" } },
            ]),
          }),
        ],
      },
    })
  })

  it("preserves catalog search offline and searches explicit tags locally", async () => {
    const upstream = vi.fn().mockRejectedValue(new Error("unavailable"))
    vi.stubGlobal("fetch", upstream)
    await getBrowseProducts({ query: "prism", sort: "az" })
    expect(db.product.count).toHaveBeenLastCalledWith({
      where: {
        AND: [
          { status: "published" },
          expect.objectContaining({
            OR: expect.arrayContaining([
              { name: { contains: "prism", mode: "insensitive" } },
            ]),
          }),
        ],
      },
    })
    await getBrowseProducts({ query: "#coding agents" })
    expect(upstream).toHaveBeenCalledTimes(1)
    expect(db.product.count).toHaveBeenLastCalledWith({
      where: {
        AND: [{ status: "published" }, { keywordIndex: expect.anything() }],
      },
    })
  })

  it("applies a USD price range before counting or paginating products", async () => {
    await getBrowseProducts({ minPriceCents: 500, maxPriceCents: 2000 })
    const range = expect.objectContaining({
      currencyCode: { equals: "USD", mode: "insensitive" },
      startingPriceCents: { gte: 500, lte: 2000 },
    })
    const where = { AND: expect.arrayContaining([{ AND: [range] }]) }
    expect(db.product.count).toHaveBeenCalledWith({ where })
    expect(db.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      }),
    )
  })

  it("requires the whole keyword query and paginates exact names within their placement group", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")))
    db.getPriorityPlacementPlanIds.mockResolvedValue(["preferred"])
    // One exact and two other sponsored hits, then one exact and three other organic hits.
    for (const size of [1, 2, 1, 3])
      db.product.count.mockResolvedValueOnce(size)
    db.product.findMany
      .mockResolvedValueOnce([{ id: "sponsored-2" }])
      .mockResolvedValueOnce([{ id: "launch-notes" }])
    const result = await getBrowseProducts({
      query: "Launch   Notes",
      page: 2,
      pageSize: 2,
    })
    const search = db.product.count.mock.calls.at(-4)![0].where.AND[0].AND[0]
    const clauses = search.AND[1].OR
    expect(clauses).toContainEqual({
      keywords: { hasEvery: ["launch", "notes"] },
    })
    expect(clauses).not.toContainEqual({
      keywords: { hasSome: expect.anything() },
    })

    const exact = {
      OR: [
        { name: { equals: "Launch Notes", mode: "insensitive" } },
        { slug: "launch-notes" },
      ],
    }
    const sponsored = { AND: [search, { planId: "preferred" }] }
    const organic = { AND: [search, { NOT: { planId: "preferred" } }] }
    expect(
      db.product.count.mock.calls.slice(-4).map(([{ where }]) => where),
    ).toEqual([
      { AND: [sponsored, exact] },
      { AND: [sponsored, { NOT: exact }] },
      { AND: [organic, exact] },
      { AND: [organic, { NOT: exact }] },
    ])
    expect(
      db.product.findMany.mock.calls
        .slice(-2)
        .map(([{ where, skip, take }]) => ({ where, skip, take })),
    ).toEqual([
      { where: { AND: [sponsored, { NOT: exact }] }, skip: 1, take: 1 },
      { where: { AND: [organic, exact] }, skip: 0, take: 1 },
    ])
    expect(result.products.map(({ id }) => id)).toEqual([
      "sponsored-2",
      "launch-notes",
    ])
    expect(result.total).toBe(7)
    expect(result.hasMore).toBe(true)
  })

  it("returns no matches for an unknown category", async () => {
    expect(
      (
        await getBrowseProducts({
          categorySlug: "missing",
        })
      ).products,
    ).toEqual([])
  })
})
