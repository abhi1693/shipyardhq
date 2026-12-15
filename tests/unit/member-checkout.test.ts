import { beforeEach, describe, expect, it, vi } from "vitest"
import { choosePlanForCheckout } from "@/actions/member/products/actions"

const db = vi.hoisted(() => ({
  activeUser: vi.fn(),
  catalog: vi.fn(),
  redirect: vi.fn(),
  checkout: vi.fn(),
  listing: vi.fn(),
  publish: vi.fn(),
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
    plan: { findMany: db.catalog },
    $transaction: async (run: (tx: unknown) => Promise<unknown>) =>
      run({ product: { updateManyAndReturn: db.publish } }),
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
  matchesPlacementPrice: vi.fn(),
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
  db.publish.mockResolvedValue([{ slug: "product" }])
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
    expect(db.publish.mock.calls[0][0].where).toEqual({
      id: "owned",
      userId: "owner",
      status: "draft",
    })
    expect(db.activeUser).toHaveBeenCalledTimes(1)
    expect(db.project).toHaveBeenCalledTimes(1)
    expect(db.checkout).not.toHaveBeenCalled()
  })
  it("never signals success on a changed, missing or unowned draft", async () => {
    db.publish.mockResolvedValue([])
    expect(await submit(["free"])).toEqual({
      error: expect.stringMatching(/publish/),
    })
    expect(db.redirect).not.toHaveBeenCalled()
    expect(db.project).not.toHaveBeenCalled()
    expect(db.refresh).not.toHaveBeenCalled()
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
