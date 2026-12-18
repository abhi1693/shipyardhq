import { beforeEach, describe, expect, it, vi } from "vitest"
import { choosePlanForCheckout } from "@/actions/member/products/actions"

const db = vi.hoisted(() => ({
  activeUser: vi.fn(),
  order: vi.fn(),
  verify: vi.fn(),
  catalog: vi.fn(),
  redirect: vi.fn(),
  checkout: vi.fn(),
  listing: vi.fn(),
  publish: vi.fn(),
  read: vi.fn(),
  schedule: vi.fn(),
  project: vi.fn(),
  reserve: vi.fn(),
  refresh: vi.fn(),
}))
vi.mock("server-only", () => ({}))
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "signed-in" }),
}))
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    db.redirect(path)
    throw new Error("REDIRECT")
  },
}))
vi.mock("@/lib/server/userStatus", () => ({
  getActiveUserByClerkId: db.activeUser,
  INACTIVE_ACCOUNT_MESSAGE: "inactive",
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    product: { findFirst: db.listing },
    $queryRaw: db.read,
    plan: { findMany: db.catalog },
    $transaction: async (run: (tx: unknown) => Promise<unknown>) =>
      run({
        product: { update: db.publish },
        $queryRaw: db.read,
        productLaunch: { create: db.schedule, upsert: db.order },
      }),
  },
}))
vi.mock("@/lib/server/planDefaults", () => ({ getDefaultPlanName: vi.fn() }))
vi.mock("@/lib/server/productPlanGrants", () => ({
  projectEffectiveProductPlanGrant: db.project,
}))
vi.mock("@/lib/server/productPlanGrantBoundarySchedule", () => ({
  enqueueProductPlanGrantBoundaryJobs: vi.fn(),
}))
vi.mock("@/lib/server/homepage/feed", () => ({
  refreshHomepageFeedCache: db.refresh,
}))
vi.mock("@/lib/server/analytics/productAnalytics", () => ({
  invalidateProductAnalyticsRecordCache: vi.fn(),
}))
vi.mock("@/lib/cache/revalidate", () => ({ revalidateProduct: vi.fn() }))
vi.mock("@/lib/app-url", () => ({
  getAppBaseUrl: () => "https://test.invalid",
}))
vi.mock("@/lib/dodo", () => ({ dodoClient: {} }))
vi.mock("@/lib/fetchDodoCustomer", () => ({
  fetchDodoCustomerByEmail: vi.fn(),
}))
vi.mock("@/lib/dodoCustomerPortal", () => ({
  createDodoCustomerPortalLinkByEmail: vi.fn(),
}))
vi.mock("@/lib/server/dodoCheckout", () => ({
  checkoutAttemptId: (value: string) => value,
  createPlanCheckout: db.checkout,
  matchesPlacementPrice: db.verify,
}))
vi.mock("@/lib/server/placementReservations", () => ({
  recordPositionChoices: db.reserve,
}))

const context = {
  productId: "owned",
  attemptId: "attempt",
  redirectPath: "https://outside.invalid",
}
const free = {
  id: "free",
  slug: "free",
  type: "one_time_price",
  isDefault: true,
  price: 0,
  assignments: [],
}
const paid = {
  ...free,
  id: "pro",
  slug: "pro",
  isDefault: false,
  price: 499,
  externalId: "configured",
}
const submit = (plans: string[], slots: string[] = []) => {
  const form = new FormData()
  for (const id of plans) form.append("planId", id)
  for (const slot of slots) form.append("position", slot)
  return choosePlanForCheckout(context, form)
}
beforeEach(() => {
  vi.resetAllMocks()
  db.activeUser.mockResolvedValue({
    id: "owner",
    firstName: "Demo",
    lastName: "User",
    email: "test@example.org",
  })
  db.catalog.mockResolvedValue([free])
  db.read.mockImplementation(async (sql: TemplateStringsArray) =>
    sql.join("").includes("FOR UPDATE")
      ? [{ id: "owned", slug: "product", status: "draft", siteKey: "host" }]
      : [{ last: null }],
  )
  db.publish.mockResolvedValue({ id: "owned" })
  db.project.mockResolvedValue({ boundaryJobs: [] })
  db.listing.mockResolvedValue({
    id: "owned",
    slug: "product",
    category: { name: "Dev", slug: "dev" },
    categories: [],
    keywords: [],
    planGrants: [],
  })
})
describe("member checkout", () => {
  it.each(
    [[], [""], ["free", "free"], Array(21).fill("paid")].map((ids) => ({
      ids,
    })),
  )(
    "rejects malformed selections before a database read ($ids)",
    async ({ ids }) => {
      expect(await submit(ids)).toHaveProperty("error")
      expect(db.catalog).not.toHaveBeenCalled()
      expect(db.publish).not.toHaveBeenCalled()
    },
  )
  it("rejects uploads and repeated placement fields", async () => {
    const form = new FormData()
    form.append("planId", new File([], "plan"))
    expect(await choosePlanForCheckout(context, form)).toHaveProperty("error")
    expect(await submit(["free"], ["weekly:1", "weekly:1"])).toHaveProperty(
      "error",
    )
    expect(db.catalog).not.toHaveBeenCalled()
  })
  it("publishes only an owned draft and derives the return link from its saved slug", async () => {
    await expect(submit(["free"])).rejects.toThrow("REDIRECT")
    expect(db.redirect).toHaveBeenCalledWith(
      "/member/products/product?upgraded=1",
    )
    expect(db.read.mock.calls[0].slice(1)).toEqual(["owned", "owner"])
    expect(db.publish.mock.calls[0][0]).toMatchObject({
      where: { id: "owned" },
      data: { status: "published", publishedAt: expect.any(Date) },
    })
    expect(db.activeUser).toHaveBeenCalledTimes(1)
    expect(db.project).toHaveBeenCalledTimes(1)
    expect(db.checkout).not.toHaveBeenCalled()
  })
  it("never signals success on a changed, missing or unowned draft", async () => {
    db.read.mockResolvedValueOnce([])
    expect(await submit(["free"])).toEqual({
      error: expect.stringMatching(/publish/),
    })
    expect(db.redirect).not.toHaveBeenCalled()
    expect(db.project).not.toHaveBeenCalled()
    expect(db.refresh).not.toHaveBeenCalled()
  })
  it("schedules a future date without publishing or charging", async () => {
    const form = new FormData()
    form.set("planId", "free")
    form.set("launchDate", "2099-01-05")
    await expect(choosePlanForCheckout(context, form)).rejects.toThrow(
      "REDIRECT",
    )
    expect(db.schedule).toHaveBeenCalledWith({
      data: {
        productId: "owned",
        siteKey: "host",
        state: "scheduled",
        launchDate: new Date("2099-01-05"),
      },
    })
    expect(db.publish).not.toHaveBeenCalled()
    expect(db.checkout).not.toHaveBeenCalled()
    expect(db.redirect).toHaveBeenCalledWith("/member/products/product")
  })
  it.each([
    ["2020-01-01"],
    ["2099-02-29"],
    ["2099-11-31"],
    ["2099-01-02T10:00:00Z"],
    ["2099-02-12", "2099-01-01"],
  ])(
    "rejects invalid, past and repeated launch dates (%s)",
    async (...dates) => {
      const form = new FormData()
      form.set("planId", "free")
      for (const date of dates) form.append("launchDate", date)
      expect(await choosePlanForCheckout(context, form)).toHaveProperty("error")
      expect(db.read).not.toHaveBeenCalled()
      expect(db.publish).not.toHaveBeenCalled()
    },
  )
  it("prevents a second free launch even if the original listing was deleted", async () => {
    db.read
      .mockResolvedValueOnce([{ id: "owned", status: "draft" }])
      .mockResolvedValueOnce([{ last: new Date("2026-01-01") }])
    expect(await submit(["free"])).toEqual({
      error: expect.stringMatching(/free launch/),
    })
    expect(db.publish).not.toHaveBeenCalled()
    expect(db.schedule).not.toHaveBeenCalled()
  })
  it("never publishes over a pending schedule or starts an early promotion", async () => {
    const pending = [
      { scheduledId: "a", scheduledDate: new Date("2099-01-01") },
    ]
    db.read
      .mockResolvedValueOnce([{ id: "owned", status: "draft" }])
      .mockResolvedValueOnce(pending)
    expect(await submit(["free"])).toHaveProperty("error")
    db.catalog.mockResolvedValue([paid])
    db.listing.mockResolvedValueOnce({ id: "owned", status: "draft" })
    db.read.mockResolvedValueOnce(pending)
    expect(await submit(["pro"])).toHaveProperty("error")
    expect(db.publish).not.toHaveBeenCalled()
    expect(db.checkout).not.toHaveBeenCalled()
  })
  it("refuses nondefault zero-price plans, extra free placements and mixed carts", async () => {
    db.catalog
      .mockResolvedValueOnce([{ ...free, isDefault: false }])
      .mockResolvedValueOnce([free])
      .mockResolvedValueOnce([free, paid])
    expect(await submit(["free"])).toHaveProperty("error")
    expect(await submit(["free"], ["weekly:2"])).toHaveProperty("error")
    expect(await submit(["free", "pro"])).toHaveProperty("error")
    expect(db.publish).not.toHaveBeenCalled()
    expect(db.checkout).not.toHaveBeenCalled()
  })
  it("never charges an inactive member, an archived listing, or an unowned product", async () => {
    db.activeUser.mockResolvedValueOnce(null)
    expect(await submit(["pro"])).toHaveProperty("error")
    expect(db.catalog).not.toHaveBeenCalled()
    db.catalog.mockResolvedValue([paid])
    db.listing.mockResolvedValue(null)
    expect(await submit(["pro"])).toHaveProperty("error")
    expect(db.listing.mock.calls[0][0].where).toEqual({
      id: "owned",
      userId: "owner",
      status: { in: ["published", "draft"] },
    })
    expect(db.reserve).not.toHaveBeenCalled()
    expect(db.checkout).not.toHaveBeenCalled()
  })
  it("blocks a stale same-day relaunch form before provider calls or placement reservations", async () => {
    const form = new FormData()
    const today = new Date().toISOString().slice(0, 10)
    form.set("relaunch", "1")
    form.set("launchDate", today)
    form.set("planId", paid.id)
    db.catalog.mockResolvedValue([paid])
    db.listing.mockResolvedValue({
      id: "owned",
      status: "published",
      launches: [{ id: "live" }],
    })
    expect(await choosePlanForCheckout(context, form)).toEqual({
      error: expect.stringContaining("already launched"),
    })
    expect(db.listing.mock.calls[0][0].select.launches.where).toEqual({
      state: "launched",
      launchDate: new Date(today),
    })
    expect(db.verify).not.toHaveBeenCalled()
    expect(db.reserve).not.toHaveBeenCalled()
    expect(db.checkout).not.toHaveBeenCalled()
  })
  it.each(["one_time_price", "recurring_price"])(
    "binds the existing %s plan and relaunch date to one checkout",
    async (type) => {
      const form = new FormData()
      form.set("relaunch", "1")
      form.set("launchDate", "2099-01-05")
      form.set("planId", "free")
      expect(await choosePlanForCheckout(context, form)).toHaveProperty("error")
      form.set("planId", paid.id)
      db.catalog.mockResolvedValue([{ ...paid, type }])
      db.verify.mockResolvedValueOnce(false).mockResolvedValue(true)
      expect(await choosePlanForCheckout(context, form)).toHaveProperty("error")
      expect(db.checkout).not.toHaveBeenCalled()
      db.read.mockImplementation(async (sql: TemplateStringsArray) =>
        sql.join("").includes("FOR UPDATE")
          ? [{ id: "owned", siteKey: "site", status: "published" }]
          : [{ last: new Date("2026-01-01") }],
      )
      db.order.mockImplementation(async ({ create }) => create)
      db.checkout.mockResolvedValue({
        url: "https://billing.invalid/start",
        sessionId: "session",
      })
      expect(await choosePlanForCheckout(context, form)).toEqual({
        checkoutUrl: "https://billing.invalid/start",
      })
      expect(db.checkout).toHaveBeenCalledWith(
        expect.objectContaining({
          plan: { externalId: paid.externalId, type },
          metadata: expect.objectContaining({
            purpose: "plan_relaunch",
            planId: paid.id,
            launchDate: "2099-01-05",
            relaunchProduct: paid.externalId,
          }),
        }),
      )
      expect(db.order.mock.calls[0][0].create).toMatchObject({
        checkoutId: "session",
        externalId: paid.externalId,
        price: paid.price,
        state: "awaiting_payment",
      })
      expect(db.publish).not.toHaveBeenCalled()
    },
  )
  it("retries a failed paid checkout with the same attempt, without publishing or redirecting", async () => {
    db.catalog.mockResolvedValue([paid])
    db.checkout
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ url: "https://billing.invalid/start" })
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      expect(await submit(["pro"])).toEqual({
        error: expect.stringMatching(/Unable to start checkout/),
      })
      expect(await submit(["pro"])).toEqual({
        checkoutUrl: "https://billing.invalid/start",
      })
      expect(db.checkout).toHaveBeenCalledTimes(2)
      for (const [args] of db.checkout.mock.calls)
        expect(args).toMatchObject({
          attemptId: context.attemptId,
          metadata: { productId: "owned", planId: "pro", userId: "owner" },
          cart: [{ product_id: "configured", quantity: 1 }],
        })
      expect(db.redirect).not.toHaveBeenCalled()
      expect(db.publish).not.toHaveBeenCalled()
    } finally {
      error.mockRestore()
    }
  })
})
