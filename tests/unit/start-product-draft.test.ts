import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  activeUser: vi.fn(),
  create: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }))
vi.mock("@/lib/server/userStatus", () => ({
  getActiveUserByClerkId: mocks.activeUser,
  INACTIVE_ACCOUNT_MESSAGE: "Inactive account",
}))
vi.mock("@/lib/prisma", () => ({
  default: { productDraft: { create: mocks.create } },
}))
vi.mock("@/actions/products/actions", () => ({ createProductAction: vi.fn() }))

import { createProductDraft } from "@/actions/product-drafts/actions"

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
