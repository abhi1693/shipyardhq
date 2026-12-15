import { beforeEach, describe, expect, it, vi } from "vitest"
import { requireSyncedMember } from "@/lib/server/syncUserFromClerk"

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  upsert: vi.fn(),
  invalidate: vi.fn(),
  active: vi.fn(),
  fresh: vi.fn(),
}))
vi.mock("server-only", () => ({}))
vi.mock("@/lib/prisma", () => ({ default: { user: { upsert: mocks.upsert } } }))
vi.mock("@/lib/server/clerkUsers", () => ({
  getClerkUserByIdCached: mocks.getUser,
}))
vi.mock("@/lib/server/userStatus", () => ({
  invalidateActiveUserCache: mocks.invalidate,
  requireActiveUserOrRedirect: mocks.active,
  loadActiveUser: mocks.fresh,
}))

const user = {
  id: "user_1",
  primaryEmailAddressId: "primary",
  emailAddresses: [
    { id: "old", emailAddress: "old@example.com" },
    { id: "primary", emailAddress: "new@example.com" },
  ],
  firstName: "Alex",
}

describe("member identity sync", () => {
  beforeEach(() => {
    mocks.getUser.mockResolvedValue(user)
    mocks.active.mockResolvedValue({ id: "member_1" })
  })

  it("leaves a matching active profile and its cache untouched", async () => {
    const existing = {
      id: "member_1",
      firstName: "Alex",
      lastName: "",
      email: "new@example.com",
    }
    mocks.fresh.mockResolvedValueOnce(existing)
    await expect(requireSyncedMember(user.id)).resolves.toEqual(existing)
    expect(mocks.upsert).not.toHaveBeenCalled()
    expect(mocks.invalidate).not.toHaveBeenCalled()
  })

  it("updates the same Clerk identity when its primary email changes", async () => {
    await expect(requireSyncedMember(user.id)).resolves.toEqual({
      id: "member_1",
    })
    const profile = {
      email: "new@example.com",
      firstName: "Alex",
      lastName: "",
    }
    expect(mocks.upsert).toHaveBeenCalledWith({
      where: { clerkId: user.id },
      update: profile,
      create: { clerkId: user.id, ...profile },
      select: { id: true },
    })
    expect(mocks.invalidate).toHaveBeenCalledWith(user.id)
    expect(mocks.active).toHaveBeenCalledWith(user.id)
  })

  it("does not transfer ownership or grant access on an email collision", async () => {
    const conflict = Object.assign(new Error("Email already linked"), {
      code: "P2002",
    })
    mocks.upsert.mockRejectedValueOnce(conflict)
    await expect(requireSyncedMember(user.id)).rejects.toBe(conflict)
    expect(mocks.upsert).toHaveBeenCalledTimes(1)
    expect(mocks.active).not.toHaveBeenCalled()
    expect(mocks.invalidate).not.toHaveBeenCalled()
  })

  it("rejects a mismatched cached identity before writing", async () => {
    await expect(requireSyncedMember("user_2")).rejects.toThrow(
      "identity mismatch",
    )
    expect(mocks.upsert).not.toHaveBeenCalled()
  })
})
