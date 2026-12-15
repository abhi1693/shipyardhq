import { beforeEach, expect, it, vi } from "vitest"
import {
  deleteCurrentMemberAccountAction as remove,
  refreshMemberProfileAction as refresh,
} from "@/actions/member/account/actions"

const state = vi.hoisted(() => ({
  auth: Object.assign(vi.fn(), { protect: vi.fn() }),
  has: vi.fn(),
  getUser: vi.fn(),
  deleteUser: vi.fn(),
  refresh: vi.fn(),
  sync: vi.fn(),
  purge: vi.fn(),
  removeProducts: vi.fn(),
  removeUser: vi.fn(),
  commit: vi.fn(),
  refreshUser: vi.fn(),
  invalidate: vi.fn(),
  invalidateClerk: vi.fn(),
  event: vi.fn(),
}))
vi.mock("@clerk/nextjs/server", () => ({
  auth: state.auth,
  clerkClient: async () => ({ users: { deleteUser: state.deleteUser } }),
  reverificationError: () => ({ error: "verify" }),
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    user: { findUnique: state.getUser },
    $transaction: async (run: (tx: unknown) => Promise<void>) => {
      await run({
        product: { deleteMany: state.removeProducts },
        user: { delete: state.removeUser },
      })
      state.commit()
    },
  },
}))
vi.mock("@/lib/server/clerkUsers", () => ({
  refreshClerkUser: state.refresh,
  invalidateClerkUser: state.invalidateClerk,
}))
vi.mock("@/lib/server/syncUserFromClerk", () => ({
  syncUserFromClerk: state.sync,
}))
vi.mock("@/lib/server/userStatus", () => ({
  invalidateActiveUserCache: state.invalidate,
}))
vi.mock("@/lib/server/homepage/feed", () => ({
  refreshHomepageFeedCache: vi.fn(),
}))
vi.mock("@/lib/blob", () => ({ deleteBlobPrefix: state.purge }))
vi.mock("@/lib/cache/revalidate", () => ({
  revalidateUser: state.refreshUser,
  revalidateUsers: vi.fn(),
  revalidateProducts: vi.fn(),
  revalidateLeaderboard: vi.fn(),
  revalidateCategories: vi.fn(),
}))
vi.mock("@/lib/server/analytics/productAnalytics", () => ({
  invalidateProductAnalyticsRecordCache: vi.fn(),
}))
vi.mock("@/lib/server/events", () => ({ dispatchEventAsync: state.event }))
vi.mock("@/lib/server/search/suggestions-cache", () => ({
  invalidateSearchSuggestionsCache: vi.fn(),
}))

const email = "member@example.test"
beforeEach(() => {
  vi.resetAllMocks()
  state.auth.mockResolvedValue({ userId: "member", has: state.has })
  state.auth.protect.mockResolvedValue({ userId: "member" })
  state.has.mockReturnValue(true)
  state.getUser.mockResolvedValue({ id: "u1", products: [{ id: "p" }] })
})

it("refreshes the signed-in identity only", async () => {
  state.refresh
    .mockResolvedValueOnce({ id: "different" })
    .mockResolvedValue({ id: "member" })
  state.sync.mockResolvedValue({ id: "u1" })
  await expect(refresh()).rejects.toThrow()
  expect(state.sync).not.toHaveBeenCalled()
  await refresh()
  expect(state.refresh).toHaveBeenCalledWith("member")
  expect(state.sync).toHaveBeenCalledWith({ id: "member" })
  expect(state.refreshUser).toHaveBeenCalledWith("u1")
})
it("requires an active owner, a confirmed email and fresh verification", async () => {
  state.auth.mockResolvedValueOnce({ userId: null })
  expect(await remove(email)).toHaveProperty("error")
  expect(await remove("   ")).toHaveProperty("error")
  state.has.mockReturnValueOnce(false)
  expect(await remove(email)).toEqual({ error: "verify" })
  expect(state.has).toHaveBeenCalledWith({ reverification: "strict" })
  expect(state.getUser).not.toHaveBeenCalled()
  state.getUser.mockResolvedValueOnce(null)
  expect(await remove(email)).toHaveProperty("error")
  expect(state.getUser).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { clerkId: "member", status: "active", email },
    }),
  )
  expect(state.removeProducts).not.toHaveBeenCalled()
  expect(state.deleteUser).not.toHaveBeenCalled()
})
it("does not commit or touch media if identity deletion is rejected", async () => {
  state.deleteUser.mockRejectedValueOnce(new Error("provider unavailable"))
  expect(await remove(email)).toHaveProperty("error")
  expect(state.commit).not.toHaveBeenCalled()
  expect(state.purge).not.toHaveBeenCalled()
  expect(state.event).not.toHaveBeenCalled()
})
it("deletes only the confirmed member and cleans up after commit", async () => {
  expect(await remove(email)).toEqual({ success: true })
  expect(state.removeProducts).toHaveBeenCalledWith({ where: { userId: "u1" } })
  expect(state.removeUser).toHaveBeenCalledWith({
    where: { clerkId: "member", status: "active", email, id: "u1" },
  })
  expect(state.deleteUser).toHaveBeenCalledWith("member")
  expect(state.commit).toHaveBeenCalledBefore(state.purge)
  expect(state.purge).toHaveBeenCalledWith("member/products/")
  expect(state.invalidate).toHaveBeenCalledWith("member")
  expect(state.invalidateClerk).toHaveBeenCalledWith("member")
  expect(state.event).toHaveBeenCalledTimes(1)
})
