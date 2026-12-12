import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getActiveUserByClerkId } from "@/lib/server/userStatus"

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  redis: { get: vi.fn(), set: vi.fn(), del: vi.fn() },
}))
vi.mock("@/lib/prisma", () => ({
  default: { user: { findUnique: mocks.findUnique } },
}))
vi.mock("@/lib/server/redis", () => ({
  getRedisClient: async () => mocks.redis,
}))
vi.mock("@/lib/server/cache", () => ({ buildCacheKey: () => "active-user" }))

const user = {
  id: "member",
  email: "alex@example.com",
  firstName: "Alex",
  lastName: "Morgan",
  role: "member",
  status: "active",
  createdAt: new Date("2026-01-01T00:00:00Z"),
  onboardedAt: new Date("2026-01-02T00:00:00Z"),
}

describe("active member cache", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development")
    mocks.findUnique.mockResolvedValue(user)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it("returns the same dates from Prisma and Redis for the profile page", async () => {
    mocks.redis.get.mockResolvedValueOnce(null)
    const fresh = await getActiveUserByClerkId("clerk-id")
    mocks.redis.get.mockResolvedValueOnce(mocks.redis.set.mock.calls[0][1])
    const cached = await getActiveUserByClerkId("clerk-id")
    expect(cached?.createdAt.toISOString()).toBe(user.createdAt.toISOString())
    expect(cached).toEqual(fresh)
    expect(mocks.findUnique).toHaveBeenCalledTimes(1)
  })

  it("preserves an incomplete onboarding state", async () => {
    mocks.redis.get.mockResolvedValueOnce(
      JSON.stringify({ ...user, onboardedAt: null }),
    )
    expect((await getActiveUserByClerkId("clerk-id"))?.onboardedAt).toBeNull()
    expect(mocks.findUnique).not.toHaveBeenCalled()
  })

  it("refreshes an invalid cached date from Prisma", async () => {
    mocks.redis.get.mockResolvedValueOnce(
      JSON.stringify({ ...user, createdAt: "invalid" }),
    )
    expect(await getActiveUserByClerkId("clerk-id")).toEqual(user)
    expect(mocks.redis.set).toHaveBeenCalledOnce()
  })
})
