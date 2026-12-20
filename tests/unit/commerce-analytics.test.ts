// @vitest-environment node
import { it, expect, vi, afterEach } from "vitest"
import {
  receiptEvents,
  queueReceipt,
  deliverCommerceEvents,
} from "@/lib/server/commerce/analytics"
import type { Tx } from "@/lib/server/commerce/ledger"
const db = vi.hoisted(() => ({
  findMany: vi.fn(),
  updateMany: vi.fn(),
  update: vi.fn(),
  createMany: vi.fn(),
}))
vi.mock("@/lib/prisma", () => ({ default: { commerceAnalytics: db } }))
const order = {
  id: "order",
  gaClient: "123.123",
  gaSession: "123",
  totalCents: 10000,
  providerMode: "live_mode",
  lines: [{ sku: "search", days: 7, units: 1, quantity: 2, priceCents: 5000 }],
}
const receipt = {
  payment_id: "payment",
  status: "succeeded",
  tax: 1000,
  total_amount: 11000,
  refunds: [],
} as const
const paid = { ...receipt, refunds: [] }
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})
it("preserves attribution and excludes tax from item revenue", () => {
  const [event] = receiptEvents(order, paid)
  expect(event.payload).toMatchObject({
    client_id: "123.123",
    events: [
      {
        name: "purchase",
        params: {
          transaction_id: "order",
          value: 100,
          tax: 10,
          session_id: 123,
          currency: "USD",
          items: [{ item_id: "search", quantity: 2, price: 50 }],
        },
      },
    ],
  })
  expect(
    receiptEvents(order, { ...paid, total_amount: 10000 })[0].payload.events[0]
      .params,
  ).toMatchObject({ value: 90, items: [{ price: 45 }] })
})
it("omits test, unattributed and failed payments", () => {
  expect(receiptEvents({ ...order, providerMode: "test_mode" }, paid)).toEqual(
    [],
  )
  expect(receiptEvents({ ...order, gaClient: null }, paid)).toEqual([])
  expect(receiptEvents(order, { ...paid, status: "failed" })).toEqual([])
})
it("keys each refund separately even after an earlier partial refund", async () => {
  const refund = {
    payment_id: "payment",
    refund_id: "first",
    is_partial: true,
    amount: 500,
    currency: "USD",
    status: "succeeded",
    business_id: "biz",
    created_at: "",
    is_refunded_by_ethoca: false,
  } as const
  const payment = {
    ...paid,
    refunds: [refund, { ...refund, refund_id: "second", amount: 400 }],
  }
  const rows = receiptEvents(order, payment)
  expect(rows.map((r) => r.id)).toEqual([
    "purchase:order",
    "refund:first",
    "refund:second",
  ])
  expect(rows[1].payload.events[0].params).toEqual({
    transaction_id: "order",
    currency: "USD",
    value: 5,
  })
  const tx = { commerceAnalytics: db } as unknown as Tx
  await queueReceipt(tx, order, payment)
  await queueReceipt(tx, order, payment)
  expect(db.createMany).toHaveBeenCalledWith({
    data: rows,
    skipDuplicates: true,
  })
  expect(
    receiptEvents(order, {
      ...paid,
      refunds: [{ ...refund, amount: 11000, is_partial: false }],
    })[1].payload.events[0].params,
  ).toMatchObject({ value: 100, tax: 10, items: [{ quantity: 2 }] })
})
it("retains failed deliveries, skips competing claims and clears only acknowledged payloads", async () => {
  vi.stubEnv("NODE_ENV", "production")
  vi.stubEnv("GOOGLE_ANALYTICS_ID", "G-TEST")
  vi.stubEnv("GOOGLE_ANALYTICS_API_SECRET", "test")
  vi.stubEnv("DODO_ENV", "live_mode")
  vi.spyOn(console, "warn").mockImplementation(() => {})
  const send = vi
    .fn()
    .mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValueOnce({ ok: true })
  vi.stubGlobal("fetch", send)
  db.findMany.mockResolvedValue([
    { ...receiptEvents(order, paid)[0], attempts: 0, createdAt: new Date() },
  ])
  db.updateMany
    .mockResolvedValueOnce({ count: 0 })
    .mockResolvedValue({ count: 1 })
  await deliverCommerceEvents()
  expect(send).not.toHaveBeenCalled()
  await deliverCommerceEvents()
  expect(db.update).not.toHaveBeenCalled()
  await deliverCommerceEvents()
  expect(db.update).toHaveBeenCalledTimes(1)
  expect(JSON.parse(send.mock.calls[1][1].body).events[0].name).toBe("purchase")
})
