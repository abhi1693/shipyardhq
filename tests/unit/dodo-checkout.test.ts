import { beforeEach, expect, it, vi } from "vitest"

const { retrieve, create, cache } = vi.hoisted(() => ({
  retrieve: vi.fn(),
  create: vi.fn(),
  cache: new Map<string, string>(),
}))
vi.mock("@/lib/dodo", () => ({
  dodoClient: { products: { retrieve }, checkoutSessions: { create } },
}))
vi.mock("@/lib/server/redis", () => ({
  getRedisClient: async () => ({
    get: async (key: string) => cache.get(key) ?? null,
    set: async (key: string, value: string) => cache.set(key, value),
  }),
}))

import {
  matchesPlacementPrice,
  checkoutAttemptId,
  createPlanCheckout,
} from "@/lib/server/dodoCheckout"

const options = {
  attemptId: "60fbf56f-a829-4a24-bbed-695285b7048c",
  plan: { externalId: "pdt_featured", type: "one_time_price" },
  productSlug: "example",
  customer: { email: "owner@example.com" },
  metadata: { userId: "user1", productId: "product1", planId: "featured" },
  returnUrl:
    "https://shipyard.example/api/billing/dodo/return?productId=product1",
}

beforeEach(() => {
  cache.clear()
  create.mockReset()
})

it("returns one session for concurrent submissions and a later retry", async () => {
  create.mockResolvedValue({ checkout_url: "https://checkout.example/one" })
  const urls = await Promise.all([
    createPlanCheckout(options),
    createPlanCheckout(options),
  ])
  expect(urls[0]).toEqual(urls[1])
  expect(await createPlanCheckout(options)).toEqual(urls[0])
  expect(create).toHaveBeenCalledTimes(1)
  expect(create.mock.calls[0][0]).toMatchObject({
    cancel_url:
      "https://shipyard.example/member/products/example/upgrade?planId=featured",
    return_url: options.returnUrl,
    product_cart: [{ product_id: "pdt_featured", quantity: 1 }],
  })
})

it("replays the same provider key after a lost response and scopes new purchases separately", async () => {
  const sessions = new Map<string, string>()
  let loseResponse = true
  create.mockImplementation(
    async (_request, { idempotencyKey }: { idempotencyKey: string }) => {
      const url =
        sessions.get(idempotencyKey) ??
        `https://checkout.example/${sessions.size + 1}`
      sessions.set(idempotencyKey, url)
      if (loseResponse) {
        loseResponse = false
        throw new Error("Response timed out")
      }
      return { checkout_url: url }
    },
  )
  await expect(createPlanCheckout(options)).rejects.toThrow("timed out")
  expect(
    await createPlanCheckout({
      ...options,
      attemptId: checkoutAttemptId(options.attemptId),
    }),
  ).toEqual({ url: "https://checkout.example/1" })
  expect(
    await createPlanCheckout({
      ...options,
      attemptId: checkoutAttemptId(undefined),
    }),
  ).toEqual({ url: "https://checkout.example/2" })
  for (const field of ["userId", "productId", "planId"] as const) {
    const result = await createPlanCheckout({
      ...options,
      metadata: { ...options.metadata, [field]: "another" },
    })
    expect(result.url).not.toBe("https://checkout.example/1")
  }
  expect(sessions.size).toBe(5)
})

it("checks the price and cadence against Dodo before taking a hold", async () => {
  const plan = {
    externalId: "pdt_week",
    type: "recurring_price",
    price: 4900,
    discount: null,
    paymentFrequencyInterval: "week",
    paymentFrequencyCount: 1,
  }
  retrieve.mockResolvedValue({
    price: {
      type: plan.type,
      price: 4900,
      currency: "USD",
      payment_frequency_interval: "Week",
      payment_frequency_count: 1,
    },
  })
  expect(await matchesPlacementPrice(plan)).toBe(true)
  expect(await matchesPlacementPrice({ ...plan, price: 1900 })).toBe(false)
  expect(
    await matchesPlacementPrice({ ...plan, paymentFrequencyInterval: "month" }),
  ).toBe(false)
})

it("keeps relaunch sessions separate by date and preserves the date on cancellation", async () => {
  create.mockResolvedValue({
    checkout_url: "https://checkout.example/relaunch",
    session_id: "session",
  })
  await createPlanCheckout(options)
  for (const launchDate of ["2099-01-05", "2099-01-06"]) {
    const session = await createPlanCheckout({
      ...options,
      metadata: {
        ...options.metadata,
        purpose: "plan_relaunch",
        launchDate,
        relaunchProduct: options.plan.externalId,
      },
    })
    expect(session.sessionId).toBe("session")
    expect(create.mock.calls.at(-1)?.[0]).toMatchObject({
      billing_currency: "USD",
      feature_flags: {
        allow_discount_code: false,
        allow_currency_selection: false,
      },
      cancel_url: expect.stringContaining(
        "relaunch=1&launchDate=" + launchDate,
      ),
    })
  }
  expect(create).toHaveBeenCalledTimes(3)
})
