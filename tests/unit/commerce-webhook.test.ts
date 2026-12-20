// @vitest-environment node
import { createHmac, randomBytes } from "node:crypto"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { POST } from "@/app/api/webhooks/dodo/route"
import { checkoutPurpose } from "@/lib/server/commerce/checkout"

const { retrieve, reconcile } = vi.hoisted(() => ({
  retrieve: vi.fn(),
  reconcile: vi.fn(),
}))
vi.mock("server-only", () => ({}))
vi.mock("@/lib/prisma", () => ({ default: {} }))
vi.mock("@/lib/dodo", async () => {
  const { default: DodoPayments } = await import("dodopayments")
  const client = new DodoPayments({
    environment: "test_mode",
    bearerToken: "test",
  })
  return { dodoClient: { webhooks: client.webhooks, payments: { retrieve } } }
})
vi.mock("@/lib/server/commerce/payments", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/commerce/payments")>()),
  reconcileServicePayment: reconcile,
}))

const secret = randomBytes(32)
const payment = {
  payment_id: "pay_service",
  metadata: { purpose: checkoutPurpose },
  status: "succeeded",
}

function delivery(type: string, data: object, tamper = false) {
  const id = "evt_paid"
  const timestamp = String(Math.floor(Date.now() / 1000))
  const body = JSON.stringify({ type, data })
  const digest = createHmac("sha256", secret)
    .update([id, timestamp, body].join("."))
    .digest("base64")
  return POST(
    new Request("https://example.org/api/webhooks/dodo", {
      method: "POST",
      headers: {
        "webhook-id": id,
        "webhook-timestamp": timestamp,
        "webhook-signature": "v1," + digest,
      },
      body: tamper ? body + " " : body,
    }),
  )
}

beforeEach(() => {
  vi.stubEnv("DODO_WEBHOOK_SECRET", "whsec_" + secret.toString("base64"))
  retrieve.mockReset().mockResolvedValue(payment)
  reconcile.mockReset()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

it("fails closed without a key or if the signed body changes", async () => {
  expect((await delivery("payment.succeeded", payment, true)).status).toBe(400)
  vi.stubEnv("DODO_WEBHOOK_SECRET", "")
  expect((await delivery("payment.succeeded", payment)).status).toBe(503)
  expect(retrieve).not.toHaveBeenCalled()
  expect(reconcile).not.toHaveBeenCalled()
})

it.each([
  ["payment.succeeded", undefined],
  ["refund.succeeded", "refund"],
  ["dispute.accepted", "dispute"],
  ["dispute.lost", "dispute"],
] as const)(
  "reconciles %s from a fresh provider receipt",
  async (type, reversal) => {
    const data =
      type === "payment.succeeded"
        ? { ...payment, total_amount: 1 }
        : { payment_id: payment.payment_id }
    expect((await delivery(type, data)).status).toBe(200)
    expect(retrieve).toHaveBeenCalledWith(payment.payment_id)
    expect(reconcile).toHaveBeenCalledExactlyOnceWith(payment, reversal)
  },
)

it("ignores unrelated receipts and non-final events", async () => {
  const other = { ...payment, metadata: {} }
  expect((await delivery("payment.succeeded", other)).status).toBe(200)
  expect((await delivery("payment.processing", payment)).status).toBe(200)
  expect(retrieve).not.toHaveBeenCalled()
  retrieve.mockResolvedValueOnce(other)
  expect((await delivery("refund.succeeded", other)).status).toBe(200)
  expect(reconcile).not.toHaveBeenCalled()
})

it("does not acknowledge an inconsistent receipt so the provider can retry", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  retrieve.mockResolvedValueOnce({ ...payment, payment_id: "other" })
  expect((await delivery("payment.succeeded", payment)).status).toBe(500)
  expect(reconcile).not.toHaveBeenCalled()
  expect(log).toHaveBeenCalledOnce()
})
