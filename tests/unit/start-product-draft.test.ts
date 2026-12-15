import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  activeUser: vi.fn(),
  products: vi.fn(),
  drafts: vi.fn(),
  matchingDrafts: vi.fn(),
  listing: vi.fn(),
  cleanup: vi.fn(),
  findDraft: vi.fn(),
  update: vi.fn(),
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
vi.mock("@/lib/server/productImages", () => ({
  removeUnusedProductImages: vi.fn(),
}))
vi.mock("@/lib/blob", () => ({ deleteBlobPrefix: mocks.cleanup }))
vi.mock("@/lib/prisma", () => {
  const client = {
    $executeRaw: vi.fn(),
    $queryRaw: mocks.matchingDrafts,
    product: { findMany: mocks.products, findUnique: mocks.listing },
    productDraft: {
      create: mocks.create,
      updateManyAndReturn: mocks.update,
      delete: mocks.remove,
      findFirst: mocks.findDraft,
      findMany: mocks.drafts,
    },
  }
  return {
    default: {
      ...client,
      $transaction: (run: (tx: typeof client) => Promise<unknown>) =>
        run(client),
    },
  }
})
vi.mock("@/actions/products/actions", () => ({ createProductAction: vi.fn() }))

import {
  createProductDraft,
  deleteProductDraftAction,
  getRecentMemberDrafts,
  saveProductDraftAction,
} from "@/actions/product-drafts/actions"

describe("starting a product listing", () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ userId: "clerk-user" })
    mocks.activeUser.mockResolvedValue({ id: "member" })
    mocks.create.mockResolvedValue({ id: "new-draft" })
    mocks.matchingDrafts.mockResolvedValue([])
    mocks.products.mockResolvedValue([])
  })

  it.each([
    [undefined, {}],
    ["app.example.com", { websiteUrl: "https://app.example.com/" }],
    ["example.com?lang=en", { websiteUrl: "https://example.com/?lang=en" }],
    ["example.com:8443", { websiteUrl: "https://example.com:8443/" }],
    ["http://example.com/", { websiteUrl: "http://example.com/" }],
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

  it.each([
    "https://shipyardhq.dev",
    "shipyardhq.dev/",
    "http://WWW.ShipyardHQ.dev:80/?utm_source=launch#about",
    "https://shipyardhq.dev.:443/",
  ])(
    "rejects an existing listing before creating a draft for %s",
    async (url) => {
      mocks.products.mockResolvedValueOnce([
        { websiteUrl: "https://shipyardhq.dev" },
      ])
      expect(await createProductDraft("member", url)).toEqual({
        error: "A product with this website URL already exists.",
      })
      expect(mocks.products).toHaveBeenCalledWith({
        where: {
          websiteUrl: { contains: "shipyardhq.dev", mode: "insensitive" },
        },
        select: { websiteUrl: true },
      })
      expect(mocks.create).not.toHaveBeenCalled()
      expect(mocks.revalidate).not.toHaveBeenCalled()
    },
  )

  it.each([
    "https://shipyardhq.dev/test",
    "shipyardhq.dev/test/",
    "https://app.shipyardhq.dev/test?utm_source=demo#start",
    "app.shipyardhq.dev:8443/%74est",
  ])("rejects a website path before starting a draft for %s", async (url) => {
    expect(await createProductDraft("member", url)).toMatchObject({
      error: expect.stringMatching(/domain or subdomain without a path/),
    })
    expect(mocks.products).not.toHaveBeenCalled()
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it.each(["https://example.com/legacy", "www.example.com/legacy"])(
    "keeps the domain reserved for %s",
    async (websiteUrl) => {
      mocks.products.mockResolvedValueOnce([{ websiteUrl }])
      expect(await createProductDraft("member", "example.com")).toMatchObject({
        error: expect.stringMatching(/already exists/),
      })
      expect(mocks.create).not.toHaveBeenCalled()
    },
  )

  it("allows distinct subdomains, including when the parent is listed", async () => {
    mocks.products.mockResolvedValueOnce([
      { websiteUrl: "https://example.com/" },
      { websiteUrl: "https://docs.example.com/app" },
      { websiteUrl: "https://app.example.com:8443/" },
      { websiteUrl: "https://app.example.com.test/" },
    ])
    expect(await createProductDraft("member", "app.example.com")).toEqual({
      draftId: "new-draft",
    })
    expect(mocks.revalidate).toHaveBeenCalledWith("/member/products")
  })

  it("checks edited URLs even when saving an incomplete draft", async () => {
    mocks.findDraft.mockResolvedValue({
      id: "draft",
      payload: { websiteUrl: "https://old.test" },
      updatedAt: new Date(0),
      productId: "prod_1",
    })
    mocks.products.mockResolvedValue([
      { websiteUrl: "http://www.example.com/?utm_source=demo" },
    ])
    const input = {
      draftId: "draft",
      step: "configuration" as const,
      expectedUpdatedAt: new Date(0).toISOString(),
      values: { websiteUrl: "https://example.com/" },
    }
    expect(
      await saveProductDraftAction({
        ...input,
        values: { websiteUrl: "https://app.example.com/test" },
      }),
    ).toMatchObject({
      fieldErrors: { websiteUrl: expect.stringMatching(/without a path/) },
    })
    expect(mocks.products).not.toHaveBeenCalled()
    expect(await saveProductDraftAction(input)).toMatchObject({
      fieldErrors: { websiteUrl: expect.stringMatching(/already exists/) },
    })
    expect(mocks.update).not.toHaveBeenCalled()
    mocks.update.mockResolvedValueOnce([{ updatedAt: new Date(1) }])
    expect(
      await saveProductDraftAction({
        ...input,
        values: { websiteUrl: "https://app.example.com" },
      }),
    ).toEqual({ success: true, updatedAt: new Date(1).toISOString() })
    expect(mocks.revalidate).toHaveBeenCalledWith("/member/products")
  })

  it("preserves both drafts when an edited website matches a different draft", async () => {
    mocks.findDraft.mockResolvedValue({
      productId: "product",
      payload: { websiteUrl: "https://old.example.org/" },
      updatedAt: new Date(0),
    })
    mocks.matchingDrafts.mockResolvedValueOnce([
      { id: "existing", websiteUrl: "http://www.example.org/?ref=launch" },
    ])
    const input = {
      draftId: "mine",
      step: "configuration" as const,
      expectedUpdatedAt: new Date(0).toISOString(),
      values: { websiteUrl: "https://example.org" },
    }
    await expect(saveProductDraftAction(input)).resolves.toMatchObject({
      existingDraftId: "existing",
      fieldErrors: {
        websiteUrl: expect.stringContaining("already have a draft"),
      },
    })
    expect(mocks.update).not.toHaveBeenCalled()
    expect(mocks.revalidate).not.toHaveBeenCalled()
    mocks.update.mockResolvedValueOnce([{ updatedAt: new Date(1) }])
    await expect(
      saveProductDraftAction({
        ...input,
        values: { websiteUrl: "https://old.example.org?ref=same" },
      }),
    ).resolves.toHaveProperty("success", true)
    expect(mocks.matchingDrafts).toHaveBeenCalledTimes(1)
  })

  it("rejects a stale draft both at load time and when a save races with another tab", async () => {
    mocks.findDraft.mockResolvedValue({
      id: "draft",
      productId: "prod_1",
      payload: {},
      updatedAt: new Date(2),
    })
    const input = {
      draftId: "draft",
      values: { name: "Test" },
      step: "configuration" as const,
      expectedUpdatedAt: new Date(1).toISOString(),
    }
    expect((await saveProductDraftAction(input)).error).toMatch(/another tab/)
    expect(mocks.update).not.toHaveBeenCalled()
    mocks.update.mockResolvedValueOnce([])
    expect(
      (
        await saveProductDraftAction({
          ...input,
          expectedUpdatedAt: new Date(2).toISOString(),
        })
      ).error,
    ).toMatch(/another tab/)
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "draft",
          mode: "member",
          userId: "member",
          updatedAt: new Date(2),
        },
      }),
    )
    expect(mocks.revalidate).not.toHaveBeenCalled()
  })

  it("requires sign-in before writing a draft", async () => {
    mocks.auth.mockResolvedValue({ userId: null })
    expect(await createProductDraft("member", "example.com")).toHaveProperty(
      "error",
    )
    expect(mocks.create).not.toHaveBeenCalled()
    expect(mocks.products).not.toHaveBeenCalled()
  })
})

describe("member draft lists", () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ userId: "clerk-user" })
    mocks.activeUser.mockResolvedValue({ id: "member" })
    mocks.drafts.mockResolvedValue([])
  })

  it("includes untouched drafts and keeps the saved step on Add product", async () => {
    mocks.drafts.mockResolvedValueOnce([
      {
        id: "new",
        payload: { websiteUrl: "https://example.com/" },
        currentStep: "configuration",
        updatedAt: new Date(),
      },
      {
        id: "saved",
        payload: { name: "Calendar" },
        currentStep: "assets",
        updatedAt: new Date(),
      },
    ])
    expect(await getRecentMemberDrafts()).toMatchObject([
      { id: "new", title: "example.com", step: "configuration" },
      { id: "saved", title: "Calendar", step: "assets" },
    ])
    const query = mocks.drafts.mock.calls[0][0]
    expect(query.where).toEqual({ userId: "member", mode: "member" })
    expect(query.take).toBe(4)
    expect(query.orderBy).toEqual([{ updatedAt: "desc" }, { id: "desc" }])
  })

  it("does not load private drafts for an inactive account", async () => {
    mocks.activeUser.mockResolvedValueOnce(null)
    expect(await getRecentMemberDrafts()).toEqual([])
    expect(mocks.drafts).not.toHaveBeenCalled()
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
    mocks.remove.mockResolvedValueOnce({ productId: "prod_demo" })
    expect((await deleteProductDraftAction("draft")).error).toBeNull()
    expect(mocks.remove).toHaveBeenCalledWith({
      where: { id: "draft", mode: "member", userId: "member" },
      select: { productId: true },
    })
    expect(mocks.cleanup).toHaveBeenCalledWith("clerk-user/products/prod_demo/")
    expect(mocks.revalidate).toHaveBeenCalledWith("/member/overview")
    expect(mocks.revalidate).toHaveBeenCalledWith("/member/products/add")
    expect(mocks.revalidate).toHaveBeenCalledWith("/member/products")
  })
  it("leaves converted draft files available on the listing", async () => {
    mocks.remove.mockResolvedValueOnce({ productId: "prod_demo" })
    mocks.listing.mockResolvedValueOnce({ id: "prod_demo" })
    expect((await deleteProductDraftAction("draft")).error).toBeNull()
    expect(mocks.cleanup).not.toHaveBeenCalled()
  })
  it("handles unavailable drafts without redirecting or disclosing ownership", async () => {
    mocks.remove.mockRejectedValueOnce({ code: "P2025" })
    expect((await deleteProductDraftAction("other", true)).error).toMatch(
      /no longer available/,
    )
    expect(mocks.revalidate).not.toHaveBeenCalled()
  })
})

it.each([
  "demo.example.org",
  "https://www.demo.example.org/?ref=link",
  "http://demo.example.org.",
])("resumes only this member’s matching draft for %s", async (website) => {
  mocks.auth.mockResolvedValue({ userId: "clerk-user" })
  mocks.activeUser.mockResolvedValue({ id: "member" })
  mocks.products.mockResolvedValue([])
  mocks.matchingDrafts.mockResolvedValueOnce([
    { id: "other-subdomain", websiteUrl: "https://app.demo.example.org" },
    { id: "different-port", websiteUrl: "https://demo.example.org:8443" },
    {
      id: "resume-me",
      websiteUrl: "http://WWW.demo.example.org?utm_source=web",
    },
  ])
  expect(await createProductDraft("member", website)).toEqual({
    draftId: "resume-me",
    resumed: true,
  })
  expect(mocks.matchingDrafts).toHaveBeenCalledWith(
    expect.any(Array),
    "member",
    "demo.example.org",
  )
  expect(mocks.create).not.toHaveBeenCalled()
})
