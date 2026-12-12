import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  activeUser: vi.fn(),
  create: vi.fn(),
  remove: vi.fn(),
  revalidate: vi.fn(),
}))

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }))
vi.mock("server-only", () => ({}))
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }))
vi.mock("@/lib/server/userStatus", () => ({
  getActiveUserByClerkId: mocks.activeUser,
  INACTIVE_ACCOUNT_MESSAGE: "Inactive account",
}))
vi.mock("@/lib/prisma", () => ({
  default: { productDraft: { create: mocks.create, deleteMany: mocks.remove } },
}))
vi.mock("@/actions/products/actions", () => ({ createProductAction: vi.fn() }))

import {
  createProductDraft,
  deleteProductDraftAction,
} from "@/actions/product-drafts/actions"

describe("starting a product listing", () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ userId: "clerk-user" })
    mocks.activeUser.mockResolvedValue({ id: "member" })
    mocks.create.mockResolvedValue({ id: "new-draft" })
  })

  it.each([
    [undefined, {}],
    [
      "example.com/app?lang=en",
      { websiteUrl: "https://example.com/app?lang=en" },
    ],
    ["example.com:8443", { websiteUrl: "https://example.com:8443/" }],
    ["http://example.com/demo", { websiteUrl: "http://example.com/demo" }],
  ])(
    "starts a new draft for the member with %s",
    async (websiteUrl, payload) => {
      expect(await createProductDraft("member", websiteUrl)).toEqual({
        draftId: "new-draft",
      })
      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ userId: "member", payload }),
        }),
      )
    },
  )

  it.each(["", "not a domain", "ftp://example.com", "http://localhost"])(
    "leaves the draft list alone for an invalid website %s",
    async (websiteUrl) => {
      expect(await createProductDraft("member", websiteUrl)).toHaveProperty(
        "error",
      )
      expect(mocks.create).not.toHaveBeenCalled()
    },
  )

  it("requires sign-in before writing a draft", async () => {
    mocks.auth.mockResolvedValue({ userId: null })
    expect(await createProductDraft("member", "example.com")).toHaveProperty(
      "error",
    )
    expect(mocks.create).not.toHaveBeenCalled()
  })
})

describe("deleting a draft", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.auth.mockResolvedValue({ userId: "clerk-user" })
    mocks.activeUser.mockResolvedValue({ id: "member" })
  })
  it("requires a single id and an active member", async () => {
    expect(
      (await deleteProductDraftAction(undefined as unknown as string)).error,
    ).toBeTruthy()
    mocks.auth.mockResolvedValueOnce({ userId: null })
    expect((await deleteProductDraftAction("draft")).error).toBeTruthy()
    expect(mocks.remove).not.toHaveBeenCalled()
  })
  it("deletes only the current member's draft and refreshes both lists", async () => {
    mocks.remove.mockResolvedValueOnce({ count: 1 })
    expect((await deleteProductDraftAction("draft")).error).toBeNull()
    expect(mocks.remove).toHaveBeenCalledWith({
      where: { id: "draft", mode: "member", userId: "member" },
    })
    expect(mocks.revalidate).toHaveBeenCalledWith("/member/overview")
    expect(mocks.revalidate).toHaveBeenCalledWith("/member/products/add")
  })
  it("handles unavailable drafts without redirecting or disclosing ownership", async () => {
    mocks.remove.mockResolvedValueOnce({ count: 0 })
    expect((await deleteProductDraftAction("other", true)).error).toMatch(
      /no longer available/,
    )
    expect(mocks.revalidate).not.toHaveBeenCalled()
  })
})
