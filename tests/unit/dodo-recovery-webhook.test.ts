// @vitest-environment node
import { createHmac } from "node:crypto"
import { afterAll, beforeAll, expect, it, vi } from "vitest"
import { dodoClient } from "@/lib/dodo"

const { fulfill, sync, snapshot, snapshotPayment, relaunch } = vi.hoisted(
  () => ({
    fulfill: vi.fn(),
    sync: vi.fn(),
    snapshot: vi.fn(),
    snapshotPayment: vi.fn(),
    relaunch: vi.fn(),
  }),
)
vi.mock("@/lib/dodo", async () => {
  const { default: Dodo } = await import("dodopayments")
  const client = new Dodo({ bearerToken: "fixture", environment: "test_mode" })
  return {
    dodoClient: {
      webhooks: client.webhooks,
      subscriptions: { retrieve: snapshot },
      payments: { retrieve: snapshotPayment },
    },
  }
})
vi.mock("@/lib/prisma", () => ({ default: {} }))
vi.mock("@/lib/server/relaunchPayment", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/relaunchPayment")>()),
  reconcileRelaunchPayment: relaunch,
}))
vi.mock("@/lib/server/productPlanGrantCache", () => ({
  refreshProductPlanGrantCaches: vi.fn(),
}))
vi.mock("@/lib/server/dodoSubscriptionPayments", () => ({
  hasVerifiedDodoSubscriptionPlanChangePayment: async () => false,
}))
vi.mock("@/lib/server/productPlanGrants", () => ({
  fulfillDodoOneTimePayment: fulfill,
  syncDodoSubscriptionGrant: sync,
  UNVERIFIED_SUBSCRIPTION_PLAN_CHANGE_REASON:
    "subscription_plan_change_unverified",
}))
vi.mock("@/lib/server/analytics/planPurchaseTracking", () => ({}))
const secret = "shipyard-local-webhook-test"
let post: typeof import("@/app/api/webhooks/dodo/route").POST
beforeAll(async () => {
  vi.stubEnv("DODO_WEBHOOK_SECRET", Buffer.from(secret).toString("base64"))
  post = (await import("@/app/api/webhooks/dodo/route")).POST
})
afterAll(() => vi.unstubAllEnvs())

function delivery(event: object) {
  const body = JSON.stringify(event)
  const timestamp = String(Math.floor(Date.now() / 1000))
  const id = "fixture-event"
  const signature = createHmac("sha256", secret)
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64")
  return new Request("https://example.invalid/api/webhooks/dodo", {
    method: "POST",
    body,
    headers: {
      "webhook-id": id,
      "webhook-timestamp": timestamp,
      "webhook-signature": `v1,${signature}`,
    },
  })
}

it.each([
  "subscription.past_due",
  "subscription.payment_method_inactive",
  "subscription.update_payment_method",
])(
  "verifies %s and reconciles its details against a fresh subscription",
  async (type) => {
    const delivered = {
      subscription_id: "sub1",
      status: "past_due",
      past_due_ends_at: "2026-12-17T01:00:00Z",
    }
    const live = { subscription_id: "sub1", status: "active", product_id: "p1" }
    const event = { type, timestamp: "2026-12-10T01:00:00Z", data: delivered }
    snapshot.mockResolvedValueOnce(live)
    sync.mockResolvedValueOnce({ outcome: "duplicate", grantChanged: false })
    expect((await post(delivery(event))).status).toBe(200)
    expect(dodoClient.subscriptions.retrieve).toHaveBeenCalledWith("sub1")
    expect(sync).toHaveBeenLastCalledWith(
      live,
      expect.objectContaining({ subscriptionEvent: event }),
    )
  },
)

it("lets Dodo retry when a concurrent read supersedes a deadline delivery", async () => {
  const data = { subscription_id: "sub1", status: "past_due" }
  snapshot.mockResolvedValueOnce(data)
  sync.mockResolvedValueOnce({
    outcome: "duplicate",
    reason: "stale_subscription_snapshot",
  })
  const response = await post(
    delivery({
      type: "subscription.past_due",
      data,
      timestamp: "2026-12-10T01:00:00Z",
    }),
  )
  expect(response.status).toBe(500)
})

it.each([
  "payment.succeeded",
  "refund.succeeded",
  "dispute.accepted",
  "dispute.lost",
])(
  "reconciles a signed %s delivery with the actual relaunch payment",
  async (type) => {
    const data = {
      payment_id: "pay_launch",
      metadata: { purpose: "product_relaunch" },
    }
    const latest = {
      ...data,
      status: "succeeded",
      checkout_session_id: "session",
    }
    snapshotPayment.mockResolvedValueOnce(latest)
    relaunch.mockResolvedValueOnce({ outcome: "applied", productId: "pilot" })
    const response = await post(
      delivery({ type, timestamp: "2026-12-10T01:00:00Z", data }),
    )
    expect(response.status).toBe(200)
    expect(snapshotPayment).toHaveBeenLastCalledWith("pay_launch")
    expect(relaunch).toHaveBeenLastCalledWith(latest, {
      revoke: type !== "payment.succeeded",
    })
  },
)
it.each([false, true])(
  "books the relaunch and grants the purchased plan (recurring %s)",
  async (recurring) => {
    const data = {
      payment_id: "pay_plan",
      metadata: { purpose: "plan_relaunch", planId: "featured" },
      status: "succeeded",
      checkout_session_id: "plan_session",
      ...(recurring ? { charge_type: "new", subscription_id: "sub_plan" } : {}),
    }
    const sub = { subscription_id: "sub_plan", status: "active" }
    if (recurring) snapshot.mockResolvedValueOnce(sub)
    snapshotPayment.mockResolvedValueOnce(data)
    relaunch.mockResolvedValueOnce({
      outcome: "applied",
      state: "scheduled",
      productId: "pilot",
    })
    const grant = recurring ? sync : fulfill
    grant.mockResolvedValueOnce({ outcome: "applied", productId: "pilot" })
    const response = await post(delivery({ type: "payment.succeeded", data }))
    expect(response.status).toBe(200)
    expect(relaunch).toHaveBeenLastCalledWith(data, { revoke: false })
    expect(grant.mock.calls.at(-1)?.[0]).toEqual(recurring ? sub : data)
  },
)
it("rejects an unsigned payment without provisioning a launch", async () => {
  relaunch.mockClear()
  const forged = delivery({
    type: "payment.succeeded",
    data: { payment_id: "fake", metadata: { purpose: "product_relaunch" } },
  })
  forged.headers.delete("webhook-signature")
  expect((await post(forged)).status).toBe(400)
  expect(relaunch).not.toHaveBeenCalled()
})
