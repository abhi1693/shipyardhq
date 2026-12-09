import { beforeEach, describe, expect, it, vi } from "vitest"

const db = vi.hoisted(() => ({
  category: { findUnique: vi.fn() },
  product: { count: vi.fn(), findMany: vi.fn() },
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
  getPriorityPlacementPlanIds: async () => [],
  buildPriorityPlanFilter: () => ({}),
  buildRegularPlanFilter: () => ({}),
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
  beforeEach(() => {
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

  it("keeps category-only filtering", async () => {
    expect(
      (await getBrowseProducts({ categorySlug: "b" })).products.map(
        (product) => product.id,
      ),
    ).toEqual(["primary-b"])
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
