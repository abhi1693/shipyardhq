import { describe, expect, it } from "vitest"

import {
  toDiscoveryFeedItem,
  toProductCardItem,
  toProductFeedItem,
} from "@/lib/products/card-item"
import { mapProductCardRecordToBase } from "@/lib/products/selects"
import type { ProductCardRecord } from "@/lib/products/selects"

const baseProduct = {
  id: "product-1",
  slug: "product-one",
  name: "Product One",
  logo: "https://example.com/logo.png",
  tagline: "A useful product",
  type: "saas",
  pricingModel: "free",
  platforms: ["web"],
  keywords: [],
  startingPriceCents: null,
  currencyCode: "USD",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  verification: { isVerified: false },
  category: { name: "Developer Tools", slug: "developer-tools" },
  categories: [],
  ProductBadge: [],
  alternatives: [],
} satisfies ProductCardRecord

describe("mapProductCardRecordToBase", () => {
  it("keeps private voting fields out of the discovery feed", () => {
    const feed = toDiscoveryFeedItem(mapProductCardRecordToBase(baseProduct))
    for (const field of ["scoreCount", "upvoteCount", "isVoted"])
      expect(feed).not.toHaveProperty(field)
  })
  it("keeps explicit empty and false card overrides while inheriting omitted fields", () => {
    const base = {
      ...mapProductCardRecordToBase(baseProduct),
      isVerified: true,
    }
    const card = toProductCardItem(base, {
      categoryName: null,
      isVerified: false,
    })
    expect(card).toMatchObject({
      categoryName: null,
      categorySlug: "developer-tools",
      isVerified: false,
      variant: "default",
      createdAt: baseProduct.createdAt.toISOString(),
    })
  })

  it("preserves category overrides and distinguishes editorial picks from sponsored placements", () => {
    const card = {
      ...mapProductCardRecordToBase(baseProduct),
      badges: ["editor-pick"],
    }
    expect(
      toProductFeedItem({ ...card, categoryName: null }, 0.25),
    ).toMatchObject({
      category: null,
      categorySlug: "developer-tools",
      createdAt: baseProduct.createdAt.toISOString(),
      variant: "default",
      shuffleRank: 0.25,
    })
    expect(toDiscoveryFeedItem(card)).toMatchObject({
      category: "Developer Tools",
      variant: "promoted",
    })
  })

  it("maps the primary category first and exposes up to three unique categories", () => {
    const product = {
      ...baseProduct,
      categories: [
        {
          category: {
            name: "Developer Tools",
            slug: "developer-tools",
          },
        },
        {
          category: {
            name: "Analytics",
            slug: "analytics",
          },
        },
        {
          category: {
            name: "Artificial Intelligence",
            slug: "artificial-intelligence",
          },
        },
        {
          category: {
            name: "Marketing",
            slug: "marketing",
          },
        },
      ],
    } satisfies ProductCardRecord

    expect(mapProductCardRecordToBase(product).categories).toEqual([
      { name: "Developer Tools", slug: "developer-tools" },
      { name: "Analytics", slug: "analytics" },
      {
        name: "Artificial Intelligence",
        slug: "artificial-intelligence",
      },
    ])
  })
})
