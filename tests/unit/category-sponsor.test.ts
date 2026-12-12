import { afterEach, expect, it, vi } from "vitest"
import {
  getCategorySponsor,
  getTagSponsor,
} from "@/lib/products/directory-sponsor"
import { sponsorQuery } from "@/lib/server/placementReservations"

const { plans, products } = vi.hoisted(() => ({
  plans: vi.fn(),
  products: vi.fn(),
}))
vi.mock("@/actions/public/plans/actions", () => ({ getPublicPlans: plans }))
vi.mock("@/lib/prisma", () => ({
  default: { product: { findMany: products } },
}))
vi.mock("@/lib/cache", async (original) => ({
  ...(await original<typeof import("@/lib/cache")>()),
  applyCache: vi.fn(),
}))

afterEach(() => {
  vi.useRealTimers()
  vi.resetAllMocks()
})

it("requires a published product with a matching category and an active grant, and gives standalone bookings priority", async () => {
  const now = new Date("2026-12-10T00:00:00Z")
  vi.useFakeTimers().setSystemTime(now)
  const features = [{ key: "categorySponsor", enabled: true }]
  const sponsored = {
    id: "booking",
    slug: "category-sponsor",
    boostForDays: 7,
    price: 2000,
    features,
  }
  const included = { id: "included", slug: "configured-plan", features }
  plans.mockResolvedValue([
    sponsored,
    included,
    {
      id: "disabled",
      slug: "other",
      features: [{ key: "categorySponsor", enabled: false }],
    },
  ])
  const bundledProduct = { slug: "bundled", planId: included.id }
  const bookedProduct = { slug: "booked", planId: sponsored.id }
  products
    .mockResolvedValueOnce([bundledProduct, bookedProduct])
    .mockResolvedValueOnce([bundledProduct])
    .mockResolvedValueOnce([])
  expect(await getCategorySponsor("analytics")).toEqual({
    product: { ...bookedProduct, sponsoredWebsiteUrl: null },
    price: "$20",
    term: "for 7 days",
  })
  expect(products).toHaveBeenCalledWith(
    expect.objectContaining({
      where: {
        AND: [
          { status: "published" },
          {
            AND: [
              sponsorQuery(
                [included.id, sponsored.id],
                "category:analytics",
                now,
              ).where,
              {
                OR: [
                  { category: { slug: "analytics" } },
                  { categories: { some: { category: { slug: "analytics" } } } },
                ],
              },
            ],
          },
        ],
      },
    }),
  )
  expect((await getCategorySponsor("analytics")).product).toEqual({
    ...bundledProduct,
    sponsoredWebsiteUrl: null,
  })
  expect((await getCategorySponsor("another-category")).product).toBeNull()
})

it("leaves the slot open without advertising a price when no plan has the feature", async () => {
  plans.mockResolvedValue([])
  expect(await getCategorySponsor("analytics")).toEqual({
    product: null,
    price: null,
    term: undefined,
  })
  expect(products).not.toHaveBeenCalled()
})

it("only grants the tag slot to enabled tag sponsors whose product carries the matching keyword", async () => {
  const now = new Date("2026-12-09T00:00:00Z")
  vi.useFakeTimers().setSystemTime(now)
  const standalone = {
    id: "tag-booking",
    slug: "tag-sponsor",
    features: [{ key: "tagSponsor", enabled: true }],
    price: 1200,
    boostForDays: 5,
  }
  plans.mockResolvedValue([
    standalone,
    {
      id: "category-booking",
      slug: "category-sponsor",
      features: [{ key: "categorySponsor", enabled: true }],
    },
  ])
  products.mockResolvedValue([
    { name: "Test sponsor", slug: "test-sponsor", planId: "tag-booking" },
  ])
  const report = await getTagSponsor("launch")
  expect(report.product?.slug).toEqual("test-sponsor")
  expect(products).toHaveBeenCalledWith(
    expect.objectContaining({
      where: {
        AND: [
          { status: "published" },
          {
            AND: [
              sponsorQuery([standalone.id], "tag:launch", now).where,
              { keywordIndex: { some: { keyword: "launch" } } },
            ],
          },
        ],
      },
    }),
  )
})
