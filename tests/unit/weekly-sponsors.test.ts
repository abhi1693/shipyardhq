import { afterEach, describe, expect, it, vi } from "vitest"
import { getWeeklySponsors } from "@/lib/server/homepage/weekly-sponsors"
import { sponsorQuery } from "@/lib/server/placementReservations"

const { findProducts, findPlans } = vi.hoisted(() => ({
  findProducts: vi.fn(),
  findPlans: vi.fn(),
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    product: { findMany: findProducts },
    planFeatureAssignment: { findMany: findPlans },
  },
}))
vi.mock("@/lib/cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cache")>()),
  applyCache: vi.fn(),
}))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe("weekly homepage sponsorships", () => {
  it("automatically includes published products with an active feature grant and keeps scheduled order", async () => {
    const now = new Date("2026-12-06T10:00:00Z")
    vi.useFakeTimers().setSystemTime(now)
    vi.stubEnv(
      "SHIPYARD_WEEKLY_SPONSORS",
      '{"2026-11-30":["expired","weekly","weekly"]}',
    )
    findPlans.mockResolvedValue([{ planId: "pro" }, { planId: "standalone" }])
    findProducts.mockResolvedValue([{ slug: "pro" }, { slug: "weekly" }])
    expect(await getWeeklySponsors("2026-11-30")).toEqual({
      lead: { slug: "weekly", sponsoredWebsiteUrl: null },
      partners: [{ slug: "pro", sponsoredWebsiteUrl: null }],
    })
    expect(findPlans).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { enabled: true, feature: { key: { in: ["heroWeeklySpot"] } } },
      }),
    )
    expect(findProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: [
            { status: "published" },
            sponsorQuery(["pro", "standalone"], "weekly:", now).where,
          ],
        },
      }),
    )
    vi.stubEnv("SHIPYARD_WEEKLY_SPONSORS", "")
    expect(await getWeeklySponsors("2026-11-30")).toEqual({
      lead: { slug: "pro", sponsoredWebsiteUrl: null },
      partners: [{ slug: "weekly", sponsoredWebsiteUrl: null }],
    })
  })

  it("shows no products if the feature is disabled on every plan", async () => {
    findPlans.mockResolvedValue([])
    expect(await getWeeklySponsors("2026-11-30")).toEqual({
      lead: null,
      partners: [],
    })
    expect(findProducts).not.toHaveBeenCalled()
  })
})

it("keeps the selected weekly card even if earlier positions are empty", async () => {
  findPlans.mockResolvedValue([{ planId: "pro" }])
  findProducts.mockResolvedValue([
    { slug: "chosen", reservations: [{ slot: "weekly:3" }] },
  ])
  expect(await getWeeklySponsors("2026-11-30")).toEqual({
    lead: null,
    partners: [null, { slug: "chosen", sponsoredWebsiteUrl: null }],
  })
})

it("rotates only within the purchased weekly card, even with duplicate grants", async () => {
  findPlans.mockResolvedValue([{ planId: "pro" }])
  const card = (slug: string, n: number) => ({
    slug,
    reservations: [{ slot: "weekly:" + n }],
  })
  findProducts.mockResolvedValue([
    card("b", 1),
    card("a", 1),
    card("a", 1),
    card("c", 3),
  ])
  const lead = []
  for (let i = 0; i < 4; i++) {
    vi.useFakeTimers().setSystemTime(new Date(Date.UTC(2026, 11, 1, i)))
    const result = await getWeeklySponsors("2026-11-30")
    lead.push(result.lead?.slug)
    expect(result.partners.map((p) => p?.slug)).toEqual([undefined, "c"])
  }
  expect(lead).toEqual(["a", "b", "a", "b"])
})
