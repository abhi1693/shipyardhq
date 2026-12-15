import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  earliestLaunchDay,
  formatLaunchWeek,
  isLaunchDay,
  launchDay,
  readLaunchDay,
} from "@/lib/products/launch"
import {
  changeLaunchDate,
  publishDueLaunches,
} from "@/lib/server/productLaunches"

const tx = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  product: { update: vi.fn(), updateMany: vi.fn() },
  productLaunch: {
    update: vi.fn(),
    delete: vi.fn(),
    updateManyAndReturn: vi.fn(),
  },
}))
vi.mock("@/lib/prisma", () => ({
  default: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
}))

describe("UTC launch calendar", () => {
  it("does not roll invalid calendar dates into a different day", () => {
    expect(isLaunchDay("2028-02-29")).toBe(true)
    for (const date of [
      "2027-02-29",
      "2026-13-01",
      "2026-01-01Z",
      "2026-1-5",
      [],
      null,
    ])
      expect(isLaunchDay(date)).toBe(false)
    const form = new FormData()
    form.set("launchDate", new File([], "fake-date"))
    expect(readLaunchDay(form, "2026-01-01")).toBeNull()
  })
  it("opens the next competition on Monday even across New Year", () => {
    expect(launchDay(new Date("2027-01-04T01:00:00+05:30"))).toBe("2027-01-03")
    expect(earliestLaunchDay("2027-01-03", "2026-12-30")).toBe("2027-01-04")
    expect(earliestLaunchDay("2027-01-04", "2026-12-30")).toBe("2027-01-04")
    expect(earliestLaunchDay("2027-01-07", "2026-12-30")).toBe("2027-01-07")
    expect(earliestLaunchDay("2026-12-30", null)).toBe("2026-12-30")
    expect(formatLaunchWeek("2027-01-01")).toBe("Dec 28, 2026 – Jan 3, 2027")
  })
})

const owner = { productId: "listing", userId: "owner" }
const listing = { id: "listing", slug: "product", status: "draft" }
const date = "2098-08-04"
const booking = {
  scheduledId: "initial",
  scheduledDate: new Date(date),
  paid: false,
}
beforeEach(() => vi.resetAllMocks())

describe("changing a launch", () => {
  it("rejects a stale date or missing booking without creating another free launch", async () => {
    tx.$queryRaw
      .mockResolvedValueOnce([listing])
      .mockResolvedValueOnce([booking])
    expect(
      await changeLaunchDate({ ...owner, previous: "2098-08-05", day: null }),
    ).toEqual({ error: "launch_changed" })
    tx.$queryRaw
      .mockResolvedValueOnce([{ ...listing, status: "published" }])
      .mockResolvedValueOnce([{ last: new Date("2026-01-01") }])
    expect(
      await changeLaunchDate({ ...owner, previous: null, day: date }),
    ).toEqual({ error: "relaunch_required" })
    expect(tx.productLaunch.delete).not.toHaveBeenCalled()
    expect(tx.productLaunch.update).not.toHaveBeenCalled()
  })
  it("can cancel a free launch before publication", async () => {
    tx.$queryRaw
      .mockResolvedValueOnce([listing])
      .mockResolvedValueOnce([booking])
    expect(
      await changeLaunchDate({ ...owner, previous: date, day: null }),
    ).toEqual({ slug: "product", launched: false })
    expect(tx.productLaunch.delete).toHaveBeenCalledWith({
      where: { id: "initial" },
    })
    expect(tx.product.update).not.toHaveBeenCalled()
  })
  it("preserves a paid relaunch when removing its date and disallows joining the same week", async () => {
    const product = { ...listing, status: "published" }
    tx.$queryRaw
      .mockResolvedValueOnce([product])
      .mockResolvedValueOnce([{ ...booking, paid: true }])
    await changeLaunchDate({ ...owner, previous: date, day: null })
    expect(tx.productLaunch.update).toHaveBeenCalledWith({
      where: { id: "initial" },
      data: { state: "credit" },
    })
    tx.$queryRaw
      .mockResolvedValueOnce([product])
      .mockResolvedValueOnce([{ creditId: "initial", last: new Date(date) }])
    expect(
      await changeLaunchDate({ ...owner, previous: null, day: date }),
    ).toEqual({ error: "invalid_launch_date" })
    expect(tx.productLaunch.update).toHaveBeenCalledTimes(1)
    expect(tx.productLaunch.delete).not.toHaveBeenCalled()
  })
})

describe("launch worker", () => {
  it("only publishes claims that are still scheduled and never resets an existing publication date", async () => {
    const now = new Date("2027-01-04T00:00:13.000Z")
    tx.$queryRaw
      .mockResolvedValueOnce([{ id: "first" }, { id: "paid" }])
      .mockResolvedValueOnce([])
    tx.productLaunch.updateManyAndReturn.mockResolvedValueOnce([
      { productId: "first" },
      { productId: "paid" },
    ])
    expect(await publishDueLaunches(now)).toEqual(["first", "paid"])
    expect(tx.productLaunch.updateManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          productId: { in: ["first", "paid"] },
          state: "scheduled",
          launchDate: { lte: new Date("2027-01-04") },
        },
        data: {
          state: "launched",
          launchedAt: now,
          launchDate: new Date("2027-01-04"),
        },
      }),
    )
    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["first", "paid"] }, status: "draft" },
      data: { status: "published", publishedAt: now },
    })
    expect(await publishDueLaunches(now)).toEqual([])
    expect(tx.product.updateMany).toHaveBeenCalledTimes(1)
  })
})
