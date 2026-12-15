import { afterEach, beforeEach, describe, it, expect, vi } from "vitest"
import type { Payment } from "dodopayments/resources/payments"
import {
  beginRelaunchCheckout,
  getRelaunchPrice,
} from "@/lib/server/relaunchCheckout"
import { reconcileRelaunchPayment } from "@/lib/server/relaunchPayment"

const store = vi.hoisted(() => ({
  product: vi.fn(),
  session: vi.fn(),
  listing: vi.fn(),
  history: vi.fn(),
  assign: vi.fn(),
  tx: {
    productLaunch: { findUnique: vi.fn(), update: vi.fn(), upsert: vi.fn() },
    $queryRaw: vi.fn(),
    productLeaderboardScore: { updateMany: vi.fn() },
  },
}))
vi.mock("@/lib/dodo", () => ({
  dodoClient: {
    products: { retrieve: store.product },
    checkoutSessions: { create: store.session },
  },
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    $transaction: (callback: (tx: typeof store.tx) => unknown) =>
      callback(store.tx),
  },
}))
vi.mock("@/lib/server/cache", () => ({
  cacheMiss: vi.fn(),
  cacheGetOrSet: ({ loader }: { loader: () => unknown }) => loader(),
}))
vi.mock("@/lib/server/productLaunches", () => ({
  lockLaunchListing: store.listing,
  readLaunchHistory: store.history,
  assignLaunchDate: store.assign,
}))

const owner = { id: "owner", email: "pilot@example.com" }
const listed = {
  id: "product",
  slug: "pilot",
  siteKey: "site",
  status: "published",
}
const today = "2026-12-18"
const day = "2026-12-21"
const price = 1250
const rate = { type: "one_time_price", currency: "USD", price }
const order = {
  id: "launch",
  productId: listed.id,
  siteKey: listed.siteKey,
  checkoutId: "session",
  externalId: "relaunch",
  price,
  paymentId: null,
  state: "awaiting_payment",
  launchDate: new Date(day),
}
const metadata = {
  productId: listed.id,
  userId: owner.id,
  purpose: "product_relaunch",
  launchDate: day,
}
const payment = {
  payment_id: "payment",
  checkout_session_id: "session",
  metadata,
  status: "succeeded",
  currency: "USD",
  total_amount: 1375,
  tax: 125,
  refunds: [],
  disputes: [],
  product_cart: [{ product_id: "relaunch", quantity: 1 }],
} as unknown as Payment
const { tx } = store
const checkout = (date = day, cents = price) =>
  beginRelaunchCheckout(owner, listed.id, date, cents)

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(new Date(today + "T12:30:00Z"))
  vi.stubEnv("DODO_RELAUNCH_PRODUCT_ID", "relaunch")
  store.product.mockResolvedValue({ product_id: "relaunch", price: rate })
  store.listing.mockResolvedValue(listed)
  store.history.mockResolvedValue({ lastLaunch: today })
  store.session.mockResolvedValue({
    session_id: "session",
    checkout_url: "https://checkout.example.com",
  })
  tx.productLaunch.findUnique.mockResolvedValue(order)
  tx.productLaunch.upsert.mockResolvedValue(order)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe("one-time relaunch checkout", () => {
  it("does not enable a free fallback for a missing or unsupported provider product", async () => {
    vi.stubEnv("DODO_RELAUNCH_PRODUCT_ID", "")
    expect(await getRelaunchPrice()).toBeNull()
    expect(await checkout()).toEqual({ error: "relaunch_unavailable" })
    expect(store.product).not.toHaveBeenCalled()
    vi.stubEnv("DODO_RELAUNCH_PRODUCT_ID", "relaunch")
    for (const invalid of [
      { type: "recurring_price" },
      { price: 0 },
      { price: 0.5 },
      { currency: "EUR" },
      { pay_what_you_want: true },
      { discount_bps: 100 },
    ]) {
      store.product.mockResolvedValueOnce({
        product_id: "relaunch",
        price: { ...rate, ...invalid },
      })
      expect(await getRelaunchPrice()).toBeNull()
    }
    expect(store.session).not.toHaveBeenCalled()
  })
  it("checks the owner, launch week, unused payments and fresh price before opening checkout", async () => {
    store.listing.mockResolvedValueOnce(undefined)
    expect(await checkout()).toEqual({ error: "listing_unavailable" })
    for (const date of ["2026-12-17", today, "2026-12-20", "2027-02-29"]) {
      expect(await checkout(date)).toEqual({ error: "invalid_launch_date" })
    }
    for (const history of [
      { lastLaunch: null },
      { lastLaunch: today, scheduled: { id: "booked" } },
      { lastLaunch: today, credit: { id: "paid" } },
    ]) {
      store.history.mockResolvedValueOnce(history)
      expect(await checkout()).toEqual({ error: "launch_changed" })
    }
    expect(await checkout(day, price - 1)).toEqual({
      error: "relaunch_price_changed",
    })
    expect(store.session).not.toHaveBeenCalled()
  })
  it("only opens a bound session and never publishes before payment", async () => {
    expect(await checkout()).toEqual({
      checkoutUrl: "https://checkout.example.com",
    })
    expect(store.session).toHaveBeenCalledWith(
      expect.objectContaining({
        product_cart: [{ product_id: "relaunch", quantity: 1 }],
        metadata,
        subscription_data: null,
        billing_currency: "USD",
        feature_flags: {
          allow_discount_code: false,
          allow_currency_selection: false,
        },
        cancel_url: expect.stringContaining("/member/products/pilot"),
        return_url: expect.stringContaining("/api/billing/dodo/return"),
      }),
      { idempotencyKey: expect.stringMatching(/^[a-f0-9]{64}$/) },
    )
    expect(tx.productLaunch.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { checkoutId: "session" },
        create: expect.objectContaining({
          price,
          productId: listed.id,
          launchDate: new Date(day),
          state: "awaiting_payment",
        }),
        update: {},
      }),
    )
    expect(store.assign).not.toHaveBeenCalled()
    await checkout()
    expect(store.session.mock.calls[1][1]).toEqual(
      store.session.mock.calls[0][1],
    )
  })
  it("rechecks eligibility after the customer or a webhook has changed the booking", async () => {
    store.history
      .mockResolvedValueOnce({ lastLaunch: today })
      .mockResolvedValueOnce({ lastLaunch: today, scheduled: {} })
    expect(await checkout()).toEqual({ error: "launch_changed" })
    expect(tx.productLaunch.upsert).not.toHaveBeenCalled()
  })
})

describe("relaunch payment verification", () => {
  it("validates owner, checkout, date and purchase before any changes", async () => {
    expect(
      (await reconcileRelaunchPayment(payment, { expectedUserId: "other" }))
        .outcome,
    ).toBe("invalid")
    tx.productLaunch.findUnique.mockResolvedValueOnce(null)
    expect((await reconcileRelaunchPayment(payment)).outcome).toBe("invalid")
    expect(tx.productLaunch.findUnique).toHaveBeenCalledWith({
      where: { checkoutId: "session" },
    })
    for (const invalid of [
      { metadata: { ...metadata, userId: true } },
      { metadata: { ...metadata, purpose: "other" } },
      { metadata: { ...metadata, productId: "another" } },
      { metadata: { ...metadata, launchDate: "2026-12-31" } },
      { subscription_id: "sub" },
      { is_multi_subscription: true },
      { checkout_session_id: null },
      { product_cart: null },
      { product_cart: [{ product_id: "other", quantity: 1 }] },
      { product_cart: [{ product_id: "relaunch", quantity: 2 }] },
      { total_amount: 0 },
      { total_amount: price - 1 },
      { currency: "EUR" },
      { discount_id: "coupon" },
      { tax: -100 },
    ]) {
      const receipt = await reconcileRelaunchPayment({
        ...payment,
        ...invalid,
      } as Payment)
      expect(receipt.outcome).toBe("invalid")
    }
    expect(
      (await reconcileRelaunchPayment({ ...payment, status: "failed" }))
        .outcome,
    ).toBe("ignored")
    expect(tx.productLaunch.update).not.toHaveBeenCalled()
    expect(store.assign).not.toHaveBeenCalled()
  })
  it("applies a successful payment once and respects later changes and cancellations on replay", async () => {
    const receipt = await reconcileRelaunchPayment(payment)
    expect(receipt).toEqual({
      outcome: "applied",
      productId: listed.id,
      state: "scheduled",
    })
    expect(store.assign).toHaveBeenCalledWith(
      tx,
      listed,
      order.id,
      day,
      new Date(),
    )
    for (const state of ["scheduled", "launched", "credit", "revoked"]) {
      tx.productLaunch.findUnique.mockResolvedValueOnce({
        ...order,
        paymentId: "payment",
        state,
        launchDate: new Date("2027-02-02"),
      })
      expect(await reconcileRelaunchPayment(payment)).toEqual({
        outcome: "duplicate",
        productId: listed.id,
        state,
      })
    }
    expect(store.assign).toHaveBeenCalledOnce()
  })
  it("honors a tax-inclusive charge for a same-day relaunch in a later week", async () => {
    vi.setSystemTime(new Date(day + "T14:00:00Z"))
    const receipt = await reconcileRelaunchPayment({
      ...payment,
      total_amount: price,
    })
    expect(receipt.state).toBe("launched")
    expect(store.assign).toHaveBeenCalledWith(
      tx,
      listed,
      order.id,
      day,
      new Date(),
    )
  })
  it("keeps the purchase available when the date passed or another payment booked the slot", async () => {
    store.history.mockResolvedValueOnce({
      lastLaunch: today,
      scheduled: { id: "second" },
    })
    expect((await reconcileRelaunchPayment(payment)).state).toBe("credit")
    vi.setSystemTime(new Date("2026-12-22"))
    expect((await reconcileRelaunchPayment(payment)).state).toBe("credit")
    expect(tx.productLaunch.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { state: "credit", paymentId: "payment" },
      }),
    )
    expect(store.assign).not.toHaveBeenCalled()
  })
  it("records refunds and terminal disputes even if they precede the success delivery", async () => {
    for (const reversal of [
      { refund_status: "partial" },
      { refund_status: "full" },
      { refunds: [{ status: "succeeded" }] },
      { disputes: [{ dispute_status: "dispute_lost" }] },
      { disputes: [{ dispute_status: "dispute_accepted" }] },
    ]) {
      expect(
        (await reconcileRelaunchPayment({ ...payment, ...reversal } as Payment))
          .state,
      ).toBe("revoked")
    }
    expect(tx.productLaunch.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { state: "revoked", paymentId: "payment" },
      }),
    )
    expect(store.assign).not.toHaveBeenCalled()
  })
  it("withdraws the refunded week's score without deleting the public listing", async () => {
    tx.productLaunch.findUnique.mockResolvedValueOnce({
      ...order,
      state: "launched",
      paymentId: "payment",
    })
    tx.$queryRaw.mockResolvedValueOnce([{ runId: "that-week", rank: 2 }])
    expect(
      (await reconcileRelaunchPayment(payment, { revoke: true })).state,
    ).toBe("revoked")
    expect(tx.productLeaderboardScore.updateMany).toHaveBeenCalledWith({
      where: { runId: "that-week", rank: { gt: 2 } },
      data: { rank: { decrement: 1 } },
    })
  })
})
