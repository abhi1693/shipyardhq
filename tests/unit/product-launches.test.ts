import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  earliestRelaunchDay,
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
    updateMany: vi.fn(),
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
  it("opens tomorrow only when this listing has launched today, across UTC year and leap boundaries", () => {
    expect(earliestRelaunchDay("2026-12-31", "2026-12-31")).toBe("2027-01-01")
    expect(earliestRelaunchDay("2028-02-28", "2028-02-28")).toBe("2028-02-29")
    expect(earliestRelaunchDay("2026-12-17", "2026-12-16")).toBe("2026-12-17")
    expect(earliestRelaunchDay("2026-12-17", null)).toBe("2026-12-17")
  })
  it("accepts today and any future day from UTC midnight", () => {
    const today = launchDay(new Date("2027-01-04T01:00:00+05:30"))
    expect(today).toBe("2027-01-03")
    const form = new FormData()
    for (const value of [
      "2027-01-02",
      "2027-01-03",
      "2027-01-04",
      "2027-04-01",
    ]) {
      form.set("launchDate", value)
      expect(readLaunchDay(form, today)).toBe(value < today ? null : value)
    }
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
  it("does not spend a credit or move a paid booking onto an occupied day", async () => {
    const today = launchDay(new Date())
    for (const previous of [null, date]) {
      const slot = previous
        ? { ...booking, paid: true }
        : { creditId: "credit" }
      tx.$queryRaw
        .mockResolvedValueOnce([{ ...listing, status: "published" }])
        .mockResolvedValueOnce([
          { ...slot, last: new Date(today), lastPublic: new Date(today) },
        ])
      expect(
        await changeLaunchDate({ ...owner, previous, day: today }),
      ).toEqual({ error: "launch_day_taken" })
    }
    expect(tx.productLaunch.update).not.toHaveBeenCalled()
    expect(tx.productLaunch.delete).not.toHaveBeenCalled()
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
  it("preserves a paid relaunch when removing its date and allows using the credit again that week", async () => {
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
      .mockResolvedValueOnce([
        { creditId: "initial", last: new Date("2098-08-03") },
      ])
    expect(
      await changeLaunchDate({ ...owner, previous: null, day: date }),
    ).toEqual({ slug: listing.slug, launched: false })
    expect(tx.productLaunch.update).toHaveBeenCalledTimes(2)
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
    expect(tx.productLaunch.updateMany).toHaveBeenCalledWith({
      where: {
        productId: { in: ["first", "paid"] },
        state: "scheduled",
        paymentId: { not: null },
        launchDate: { lt: new Date("2027-01-04") },
      },
      data: { state: "credit" },
    })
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
