// @vitest-environment node
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest"
import type { Payment } from "dodopayments/resources/payments"
import type { CommerceOffer } from "@/lib/vendor/prisma/client"
import { readCart } from "@/lib/commerce/catalog"
import { bookingDates, firstAvailable } from "@/lib/commerce/creative"
import {
  checkProviderProduct,
  priceLines,
  checkoutPurpose,
} from "@/lib/server/commerce/checkout"
import { verifyServicePayment } from "@/lib/server/commerce/payments"
import { validateReceipt } from "@/lib/server/commerce/fulfillment"

const { product } = vi.hoisted(() => ({ product: vi.fn() }))
vi.mock("server-only", () => ({}))
vi.mock("@/lib/prisma", () => ({ default: {} }))
vi.mock("@/lib/dodo", () => ({
  dodoClient: { products: { retrieve: product } },
}))
beforeEach(() => product.mockReset())
afterEach(() => vi.unstubAllEnvs())

const item = { sku: "article", quantity: 3, version: 2 } as const
const offer: CommerceOffer = {
  sku: "article",
  priceCents: 4900,
  version: 2,
  capacity: 0,
  days: 0,
  units: 1,
  externalId: "pdt_story",
  enabled: true,
  updatedAt: new Date(0),
}
describe("fixed price cart", () => {
  it("quotes only the current server offer and drops client prices and destinations", () => {
    const cart = readCart([
      {
        ...item,
        priceCents: 1,
        units: 99,
        externalId: "free",
        userId: "other",
        productId: "x",
        day: "2030-01-01",
      },
    ])
    expect(cart).toEqual([item])
    expect(priceLines(cart, [offer])).toEqual([
      { ...item, externalId: "pdt_story", priceCents: 4900, days: 0, units: 1 },
    ])
  })
  it.each([0, -1, 1.5, NaN, Infinity, 100, Number.MAX_SAFE_INTEGER, "2", null])(
    "rejects malformed quantities %s",
    (quantity) => {
      expect(readCart([{ ...item, quantity }])).toEqual([])
    },
  )
  it.each([
    { sku: "missing" },
    { sku: "__proto__" },
    { sku: "billboard", quantity: 4 },
    { version: 0 },
    { version: 1.1 },
  ])("rejects the entire cart for an invalid item %j", (patch) => {
    expect(
      readCart([
        { ...item, sku: "promoted" },
        { ...item, ...patch },
      ]),
    ).toEqual([])
  })
  it("rejects duplicates and stale or disabled offers", () => {
    expect(readCart([item, item])).toEqual([])
    for (const change of [
      { enabled: false },
      { version: 3 },
      { externalId: null },
    ]) {
      expect(() => priceLines([item], [{ ...offer, ...change }])).toThrow(
        /changed or is unavailable/,
      )
    }
  })
  it("checks provider ID and fixed one-time USD price", async () => {
    const price = { price: 4900, type: "one_time_price", currency: "USD" }
    const data = { product_id: "pdt_story", is_recurring: false, price }
    product.mockResolvedValueOnce(data)
    await expect(
      checkProviderProduct("pdt_story", 4900),
    ).resolves.toBeUndefined()
    for (const patch of [
      { is_recurring: true },
      { product_id: "other" },
      ...[
        { price: 1 },
        { discount: 100 },
        { discount_bps: 10 },
        { currency: "EUR" },
        { pay_what_you_want: true },
        { type: "recurring_price" },
      ].map((values) => ({ price: { ...price, ...values } })),
    ]) {
      product.mockResolvedValueOnce({ ...data, ...patch })
      await expect(checkProviderProduct("pdt_story", 4900)).rejects.toThrow(
        /one-time price/,
      )
    }
  })
})

const order: Parameters<typeof verifyServicePayment>[1] = {
  id: "order",
  gaClient: null,
  gaSession: null,
  userId: "owner",
  state: "pending",
  totalCents: 14700,
  sessionId: "session",
  paymentId: null,
  paidAt: null,
  attempt: "one",
  createdAt: new Date(0),
  updatedAt: new Date(0),
  providerMode: "test_mode",
  lines: [{ id: "line", orderId: "order", ...priceLines([item], [offer])[0] }],
}
const payment: Payment = {
  accepted_policies: [],
  billing: { country: "US" },
  brand_id: "brand",
  business_id: "business",
  created_at: new Date(0).toISOString(),
  customer: {
    customer_id: "buyer",
    name: "Test Maker",
    email: "maker@example.org",
  },
  digital_products_delivered: false,
  disputes: [],
  includes_usage: false,
  is_multi_subscription: false,
  is_update_payment_method: false,
  payment_provider: "dodo",
  refunds: [],
  retry_attempt: 0,
  service_periods: [],
  settlement_amount: order.totalCents,
  settlement_currency: "USD",
  subscription_ids: [],
  terms_accepted: true,
  metadata: {
    purpose: checkoutPurpose,
    orderId: order.id,
    userId: order.userId,
  },
  status: "succeeded",
  checkout_session_id: "session",
  payment_id: "payment",
  total_amount: order.totalCents,
  currency: "USD",
  product_cart: [{ product_id: "pdt_story", quantity: 3 }],
}

describe("Dodo receipt verification", () => {
  it("accepts the purchased line including applicable taxes", () => {
    expect(verifyServicePayment(payment, order)).toBe("paid")
    expect(
      verifyServicePayment(
        { ...payment, tax: 300, total_amount: 15000 },
        order,
      ),
    ).toBe("paid")
  })
  it.each([
    { status: "processing" },
    { status: "failed" },
    { payment_id: "" },
    { checkout_session_id: "unrelated" },
    { subscription_id: "sub" },
    { is_multi_subscription: true },
    { charge_type: "renewal" },
    { subscription_ids: ["sub"] },
    { is_update_payment_method: true },
    { includes_usage: true },
    { total_amount: "14700" },
    { total_amount: null },
    { metadata: {} },
    { metadata: { ...payment.metadata, orderId: "different" } },
    { metadata: { ...payment.metadata, userId: "other" } },
    { currency: "EUR" },
    { total_amount: 14699 },
    { tax: -1 },
    { tax: 1.5 },
    { tax: 99999 },
    { discount_id: "discount" },
    { product_cart: [] },
    { product_cart: [{ product_id: "pdt_story", quantity: 4 }] },
    { product_cart: [{ product_id: "pdt_article", quantity: 3 }] },
    { product_cart: [{ product_id: "pdt_story", quantity: 3, addons: [{}] }] },
  ])("refuses a mismatched receipt %j", (patch) => {
    expect(() =>
      verifyServicePayment({ ...payment, ...patch } as Payment, order),
    ).toThrow()
  })
  it("keeps a partial refund on hold, and cannot reopen reversed orders on replay", () => {
    expect(
      verifyServicePayment({ ...payment, refund_status: "partial" }, order),
    ).toBe("held")
    expect(verifyServicePayment(payment, { ...order, state: "held" })).toBe(
      "held",
    )
    expect(verifyServicePayment(payment, order, "refund")).toBe("held")
    expect(
      verifyServicePayment({ ...payment, refund_status: "full" }, order),
    ).toBe("reversed")
    expect(verifyServicePayment(payment, order, "dispute")).toBe("reversed")
    expect(verifyServicePayment(payment, { ...order, state: "reversed" })).toBe(
      "reversed",
    )
    expect(() =>
      verifyServicePayment(payment, { ...order, paymentId: "other" }),
    ).toThrow()
  })
})

describe("placement reservations and directory receipts", () => {
  it("accepts adjacent UTC runs and preserves capacity per target", () => {
    const first = bookingDates(new Date("2027-01-31T23:59:59Z"))
    expect(first).toHaveLength(84)
    expect(first[0]).toBe("2027-02-02")
    const taken = [
      {
        sku: "category",
        target: "design",
        position: 1,
        start: first[7],
        end: first[14],
      },
    ]
    const slot = (start: string, capacity = 1, target = "design") =>
      firstAvailable(taken, "category", target, start, 7, capacity)
    expect(slot(first[0])).toBe(1)
    expect(slot(first[1])).toBeNull()
    expect(slot(first[13])).toBeNull()
    expect(slot(first[14])).toBe(1)
    expect(slot(first[7], 2)).toBe(2)
    expect(slot(first[7], 1, "analytics")).toBe(1)
  })
  it("keeps submission receipts on the directory’s domain", () => {
    const safe = "https://submit.example.org/listing/123"
    expect(validateReceipt(safe, "www.example.org")).toBe(safe)
    for (const url of [
      "http://example.org/",
      "https://attackerexample.org/",
      "https://example.org.other.example",
      "https://login:pass@example.org/",
      "https://example.org:3000/login",
      "https://example.org/?session_id=private",
      "https://example.org/?token=secret",
      "invalid",
    ]) {
      expect(() => validateReceipt(url, "example.org")).toThrow(/receipt/)
    }
  })
})
