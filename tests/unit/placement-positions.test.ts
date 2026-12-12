import {
  allocateCart,
  conflictsWithPlan,
  positionGroups,
  validPositions,
} from "@/lib/pricing/positions"
import { expect, it } from "vitest"
const targets = {
  categories: [{ slug: "design", name: "Design" }],
  keywords: ["Vector"],
}
const pro = {
  slug: "pro",
  features: ["heroWeeklySpot", "homepageFeaturedPartner"],
}
const weekly = { slug: "weekly-sponsor", features: ["heroWeeklySpot"] }
const category = { slug: "category-sponsor", features: ["categorySponsor"] }
const featured = { slug: "featured", features: ["priorityPlacement"] }
it("accepts only non-overlapping extras on paid listings", () => {
  const conflict = (plan: typeof pro, other: typeof pro) =>
    conflictsWithPlan(
      plan.slug,
      positionGroups(plan.slug, plan.features, targets),
      [other],
    )
  expect(conflict(weekly, featured)).toBe(false)
  expect(conflict(weekly, pro)).toBe(true)
  expect(conflict(pro, weekly)).toBe(true)
  expect(conflict(category, pro)).toBe(false)
  expect(conflict(category, category)).toBe(true)
  expect(conflict(pro, featured)).toBe(true)
})
it("rejects invalid targets, unrelated rows and duplicate picks", () => {
  const groups = positionGroups(pro.slug, pro.features, targets)
  expect(validPositions(groups, ["weekly:2", "weekly:2"])).toBe(false)
  expect(validPositions(groups, ["weekly:2", "partner:4:1"])).toBe(true)
  expect(
    validPositions(
      positionGroups(
        "featured-partner-row-2",
        ["homepageFeaturedPartner"],
        targets,
      ),
      ["partner:4:2"],
    ),
  ).toBe(false)
  expect(
    validPositions(positionGroups(category.slug, category.features, targets), [
      "category:other",
    ]),
  ).toBe(false)
})

it("derives quantities from distinct positions and rejects overlapping or incompatible carts", () => {
  const line = (plan: typeof pro, type = "one_time_price") => ({
    ...plan,
    id: plan.slug,
    type,
    features: plan.features.map((key) => ({ key, enabled: true })),
  })
  const w = line(weekly, "recurring_price"),
    f = line(featured, "recurring_price"),
    c = line(category)
  expect(allocateCart([f, w], ["weekly:1", "weekly:4"], targets)).toBeNull()
  const first = line({
    slug: "featured-partner",
    features: ["homepageFeaturedPartner"],
  })
  const second = line({
    slug: "featured-partner-row-2",
    features: ["homepageFeaturedPartner"],
  })
  expect(
    allocateCart([first], ["partner:4:1", "partner:4:2"], targets),
  ).toBeNull()
  expect(
    allocateCart([first, second], ["partner:4:1", "partner:28:2"], targets),
  ).toHaveLength(2)
  expect(
    allocateCart([w, c], ["weekly:1", "category:design"], targets),
  ).toBeNull()
  expect(allocateCart([w], ["weekly:1", "weekly:1"], targets)).toBeNull()
  expect(
    allocateCart([line(pro), w], ["weekly:1", "partner:4:1"], targets),
  ).toBeNull()
  expect(
    allocateCart([f, w, c], ["weekly:1", "category:design"], targets),
  ).toBeNull()
  expect(allocateCart([f, w], ["weekly:1"], targets)).toHaveLength(2)
})
