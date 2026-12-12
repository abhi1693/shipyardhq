import {
  CATEGORY_SPONSOR_FEATURE_KEY,
  FEATURED_PARTNER_POSITIONS,
  FEATURED_PARTNERS_PER_ROW,
  HERO_WEEKLY_SPOT_FEATURE_KEY,
  HOMEPAGE_FEATURED_PARTNER_FEATURE_KEY,
  TAG_SPONSOR_FEATURE_KEY,
  isFeaturedPartnerPlan,
  placementSlug,
  CATEGORY_SPONSOR_PLAN_SLUG,
  TAG_SPONSOR_PLAN_SLUG,
  WEEKLY_SPONSOR_PLAN_SLUG,
} from "@/lib/constants"
import { weeklySponsorSlots } from "@/lib/homepage/feed-constants"

export type PlacementTargets = {
  categories: { slug: string; name: string }[]
  keywords: string[]
}
export type PositionGroup = {
  key: string
  title: string
  options: { id: string; label: string }[]
}
export function positionGroups(
  slug: string,
  features: string[],
  targets: PlacementTargets,
) {
  const groups: PositionGroup[] = []
  if (features.includes(HERO_WEEKLY_SPOT_FEATURE_KEY)) {
    groups.push({
      key: "weekly",
      title: "Weekly sponsor",
      options: Array.from({ length: weeklySponsorSlots }, (_, i) => ({
        id: "weekly:" + (i + 1),
        label:
          i === 0 ? "1 · Home, Guides & Browse" : i + 1 + " · Home & Guides",
      })),
    })
  }
  if (features.includes(HOMEPAGE_FEATURED_PARTNER_FEATURE_KEY)) {
    groups.push({
      key: "partner",
      title: "Featured partner",
      options: FEATURED_PARTNER_POSITIONS.filter(
        (row) =>
          !isFeaturedPartnerPlan(slug) || row.slug === placementSlug(slug),
      ).flatMap((row) =>
        Array.from({ length: FEATURED_PARTNERS_PER_ROW }, (_, i) => ({
          id: "partner:" + row.after + ":" + (i + 1),
          label: "After " + row.after + " · " + (i === 0 ? "Left" : "Right"),
        })),
      ),
    })
  }
  if (features.includes(CATEGORY_SPONSOR_FEATURE_KEY)) {
    groups.push({
      key: "category",
      title: "Category sponsor",
      options: targets.categories.map((c) => ({
        id: "category:" + c.slug,
        label: c.name,
      })),
    })
  }
  if (features.includes(TAG_SPONSOR_FEATURE_KEY)) {
    groups.push({
      key: "tag",
      title: "Tag sponsor",
      options: Array.from(
        new Set(
          targets.keywords.map((k) => k.trim().toLowerCase()).filter(Boolean),
        ),
        (keyword) => ({ id: "tag:" + keyword, label: keyword }),
      ),
    })
  }
  return groups
}

// One weekly card and one side of each featured row per product.
export function positionScope(slot: string) {
  const [kind, row] = slot.split(":")
  if (kind === "weekly") return kind
  if (kind === "partner") return "partner:" + row
  return slot
}

export function validPositions(groups: PositionGroup[], slots: string[]) {
  return (
    groups.length === slots.length &&
    groups.every((group) =>
      group.options.some((option) => slots.includes(option.id)),
    )
  )
}

export function standaloneKind(value: string) {
  const slug = placementSlug(value)
  if (isFeaturedPartnerPlan(slug)) return "partner"
  if (slug === CATEGORY_SPONSOR_PLAN_SLUG) return "category"
  if (slug === TAG_SPONSOR_PLAN_SLUG) return "tag"
  if (slug === WEEKLY_SPONSOR_PLAN_SLUG) return "weekly"
}
export function conflictsWithPlan(
  slug: string,
  groups: PositionGroup[],
  existing: { slug: string; features: string[] }[],
) {
  const kind = standaloneKind(slug)
  return existing.some((plan) => {
    const other = standaloneKind(plan.slug)
    if (!kind && !other) return true
    if (other) return groups.some((g) => g.key === other)
    return positionGroups(plan.slug, plan.features, {
      categories: [],
      keywords: [],
    }).some((g) => g.key === kind)
  })
}

type CartPlan = {
  id: string
  slug: string
  type: string
  features: { key: string; enabled: boolean }[]
}
export function allocateCart<T extends CartPlan>(
  plans: T[],
  slots: string[],
  targets: PlacementTargets,
) {
  if (
    !plans.length ||
    plans.length > 20 ||
    plans.some((plan) => plan.type !== plans[0].type) ||
    new Set(plans.map((p) => p.id)).size !== plans.length ||
    new Set(slots.map(positionScope)).size !== slots.length
  )
    return null
  const assigned = new Set<string>()
  const lines = []
  const included = new Set<string>()
  for (const [index, plan] of plans.entries()) {
    const groups = positionGroups(
      plan.slug,
      plan.features.filter((f) => f.enabled).map((f) => f.key),
      targets,
    )
    const kind = standaloneKind(plan.slug)
    if (
      kind
        ? groups.length !== 1 || groups[0].key !== kind || included.has(kind)
        : index !== 0
    )
      return null
    const positions = groups.flatMap((g) =>
      g.options.map((o) => o.id).filter((id) => slots.includes(id)),
    )
    if (kind ? !positions.length : !validPositions(groups, positions))
      return null
    if (!kind) groups.forEach((g) => included.add(g.key))
    for (const slot of positions) {
      if (assigned.has(slot)) return null
      assigned.add(slot)
    }
    lines.push({ plan, positions, quantity: kind ? positions.length : 1 })
  }
  return assigned.size === slots.length ? lines : null
}
