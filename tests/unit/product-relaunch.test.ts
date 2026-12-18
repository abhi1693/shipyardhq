import { afterEach, beforeEach, describe, it, expect, vi } from "vitest"
import type { Payment } from "dodopayments/resources/payments"
import { beginRelaunchCheckout } from "@/lib/server/relaunchCheckout"
import {
  isRelaunchPayment,
  reconcileRelaunchPayment,
} from "@/lib/server/relaunchPayment"

const store = vi.hoisted(() => ({
  session: vi.fn(),
  listing: vi.fn(),
  history: vi.fn(),
  assign: vi.fn(),
  tx: {
    productLaunch: { findUnique: vi.fn(), update: vi.fn(), upsert: vi.fn() },
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn(),
    productLeaderboardScore: { deleteMany: vi.fn(), createMany: vi.fn() },
  },
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    $transaction: (callback: (tx: typeof store.tx) => unknown) =>
      callback(store.tx),
  },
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
  beginRelaunchCheckout(
    owner.id,
    listed.id,
    date,
    order.externalId,
    cents,
    store.session,
  )

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(new Date(today + "T12:30:00Z"))
  store.listing.mockResolvedValue(listed)
  store.history.mockResolvedValue({
    lastLaunch: "2026-12-17",
    lastPublicLaunch: "2026-12-17",
  })
  store.session.mockResolvedValue({
    sessionId: "session",
    url: "https://checkout.example.com",
  })
  tx.productLaunch.findUnique.mockResolvedValue(order)
  tx.productLaunch.upsert.mockResolvedValue(order)
})
afterEach(() => {
  vi.useRealTimers()
})

describe("plan relaunch checkout", () => {
  it("checks the owner, launch date and unused payments before opening checkout", async () => {
    store.listing.mockResolvedValueOnce(undefined)
    expect(await checkout()).toEqual({ error: "listing_unavailable" })
    for (const date of ["2026-12-17", "2027-02-29"]) {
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
    expect(await checkout(day, 0)).toEqual({
      error: "invalid_plan",
    })
    expect(store.session).not.toHaveBeenCalled()
  })
  it("rejects a second appearance today before opening checkout and still allows tomorrow", async () => {
    store.history.mockResolvedValue({
      lastLaunch: today,
      lastPublicLaunch: today,
    })
    expect(await checkout(today)).toEqual({ error: "launch_day_taken" })
    expect(store.session).not.toHaveBeenCalled()
    tx.productLaunch.upsert.mockResolvedValueOnce({
      ...order,
      launchDate: new Date("2026-12-19"),
    })
    expect(await checkout("2026-12-19")).toHaveProperty("checkoutUrl")
  })
  it("checks for a launch during checkout creation before returning the provider URL", async () => {
    store.history
      .mockResolvedValueOnce({
        lastLaunch: "2026-12-17",
        lastPublicLaunch: "2026-12-17",
      })
      .mockResolvedValueOnce({ lastLaunch: today, lastPublicLaunch: today })
    expect(await checkout(today)).toEqual({ error: "launch_day_taken" })
    expect(store.session).toHaveBeenCalledOnce()
    expect(tx.productLaunch.upsert).not.toHaveBeenCalled()
  })
  it("does not block another product that shares a website's free-launch history", async () => {
    store.history.mockResolvedValue({
      lastLaunch: today,
      lastPublicLaunch: null,
    })
    tx.productLaunch.upsert.mockResolvedValueOnce({
      ...order,
      launchDate: new Date(today),
    })
    expect(await checkout(today)).toHaveProperty("checkoutUrl")
  })
  it.each([today, "2026-12-19", "2026-12-20"])(
    "books %s without waiting for Monday",
    async (date) => {
      const selected = { ...order, launchDate: new Date(date) }
      tx.productLaunch.upsert.mockResolvedValueOnce(selected)
      tx.productLaunch.findUnique.mockResolvedValueOnce(selected)
      expect(await checkout(date)).toHaveProperty("checkoutUrl")
      const receipt = await reconcileRelaunchPayment({
        ...payment,
        metadata: { ...metadata, launchDate: date },
      })
      expect(receipt.state).toBe(date === today ? "launched" : "scheduled")
    },
  )
  it("only opens a bound session and never publishes before payment", async () => {
    expect(await checkout()).toEqual({
      checkoutUrl: "https://checkout.example.com",
    })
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
  it("accepts existing plan checkouts and skips inherited metadata on renewals", async () => {
    const plan = {
      ...metadata,
      purpose: "plan_relaunch",
      planId: "featured",
      relaunchProduct: order.externalId,
    }
    expect(
      (await reconcileRelaunchPayment({ ...payment, metadata: plan })).state,
    ).toBe("scheduled")
    const enrollment: Payment = {
      ...payment,
      metadata: { ...plan, relaunchSubscription: "1" },
      subscription_id: "subscription",
      charge_type: "new",
      product_cart: null,
    }
    expect((await reconcileRelaunchPayment(enrollment)).state).toBe("scheduled")
    expect(isRelaunchPayment({ ...enrollment, charge_type: "renewal" })).toBe(
      false,
    )
    expect(
      isRelaunchPayment({ ...enrollment, charge_type: "plan_change" }),
    ).toBe(false)
    expect(
      (
        await reconcileRelaunchPayment({
          ...enrollment,
          metadata: { ...enrollment.metadata, relaunchProduct: "wrong" },
        })
      ).outcome,
    ).toBe("invalid")
  })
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
  it("keeps the second payment as a credit when another launch went live today", async () => {
    vi.setSystemTime(new Date(day + "T09:30:00Z"))
    store.history.mockResolvedValue({ lastLaunch: day, lastPublicLaunch: day })
    expect(await reconcileRelaunchPayment(payment)).toEqual({
      outcome: "applied",
      productId: listed.id,
      state: "credit",
    })
    expect(tx.productLaunch.update).toHaveBeenCalledWith({
      where: { id: order.id, state: "awaiting_payment" },
      data: { state: "credit", paymentId: payment.payment_id },
    })
    expect(store.assign).not.toHaveBeenCalled()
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
  it("falls back to the best remaining day after a refund and reranks the recap", async () => {
    tx.productLaunch.findUnique.mockResolvedValueOnce({
      ...order,
      state: "launched",
      paymentId: "payment",
    })
    tx.$queryRaw
      .mockResolvedValueOnce([
        {
          id: "that-week",
          periodStart: new Date(day),
          periodEnd: new Date("2026-12-28"),
        },
      ])
      .mockResolvedValueOnce([
        {
          productId: listed.id,
          browserRequests: 1,
          browserVisits: 1,
          scoredRequests: 1,
          scoredVisits: 1,
          upvotes: 1,
        },
      ])
    expect(
      (
        await reconcileRelaunchPayment(payment, {
          revoke: true,
          now: new Date("2026-12-29"),
        })
      ).state,
    ).toBe("revoked")
    expect(tx.productLeaderboardScore.deleteMany).toHaveBeenCalledWith({
      where: { runId: "that-week", productId: { in: [listed.id] } },
    })
    expect(tx.productLeaderboardScore.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          productId: listed.id,
          runId: "that-week",
          upvotes: 1,
        }),
      ],
    })
    expect(tx.$executeRaw).toHaveBeenCalledOnce()
  })
})
