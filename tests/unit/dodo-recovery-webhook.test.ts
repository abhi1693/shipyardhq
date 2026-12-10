// @vitest-environment node
import { createHmac } from "node:crypto"
import { afterAll, beforeAll, expect, it, vi } from "vitest"
import { dodoClient } from "@/lib/dodo"

const { sync, snapshot } = vi.hoisted(() => ({
  sync: vi.fn(),
  snapshot: vi.fn(),
}))
vi.mock("@/lib/dodo", async () => {
  const { default: Dodo } = await import("dodopayments")
  const client = new Dodo({ bearerToken: "fixture", environment: "test_mode" })
  return {
    dodoClient: {
      webhooks: client.webhooks,
      subscriptions: { retrieve: snapshot },
    },
  }
})
vi.mock("@/lib/server/productPlanGrantCache", () => ({
  refreshProductPlanGrantCaches: vi.fn(),
}))
vi.mock("@/lib/server/dodoSubscriptionPayments", () => ({
  hasVerifiedDodoSubscriptionPlanChangePayment: async () => false,
}))
vi.mock("@/lib/server/productPlanGrants", () => ({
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
