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
vi.mock("@/lib/blob", () => ({ deleteBlobPrefix: mocks.cleanup }))
vi.mock("@/lib/prisma", () => {
  const client = {
    $executeRaw: vi.fn(),
    $queryRaw: mocks.matchingDrafts,
    product: { findMany: mocks.products, findUnique: mocks.listing },
    productDraft: {
      create: mocks.create,
      update: mocks.update,
      delete: mocks.remove,
      findFirst: mocks.findDraft,
      findMany: mocks.drafts,
      fields: { createdAt: "createdAt" },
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
  getMemberDrafts,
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

  it("keeps an existing path-based listing's domain reserved", async () => {
    mocks.products.mockResolvedValueOnce([
      { websiteUrl: "https://example.com/legacy" },
    ])
    expect(await createProductDraft("member", "example.com")).toMatchObject({
      error: expect.stringMatching(/already exists/),
    })
    expect(mocks.create).not.toHaveBeenCalled()
  })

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

  it("checks edited URLs even when saving without step validation", async () => {
    mocks.findDraft.mockResolvedValue({
      id: "draft",
      payload: { websiteUrl: "https://old.test" },
    })
    mocks.products.mockResolvedValue([
      { websiteUrl: "http://www.example.com/?utm_source=demo" },
    ])
    const input = {
      draftId: "draft",
      step: "configuration" as const,
      validate: false,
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
    mocks.update.mockResolvedValueOnce({ id: "draft" })
    expect(
      await saveProductDraftAction({
        ...input,
        values: { websiteUrl: "https://app.example.com" },
      }),
    ).toEqual({ success: true })
    expect(mocks.revalidate).toHaveBeenCalledWith("/member/products")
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

  it("includes untouched drafts and keeps the saved step on Your products", async () => {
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
    expect(await getMemberDrafts("all")).toMatchObject([
      { id: "new", title: "example.com", step: "configuration" },
      { id: "saved", title: "Calendar", step: "assets" },
    ])
    const query = mocks.drafts.mock.calls[0][0]
    expect(query.where).toEqual({ userId: "member", mode: "member" })
    expect(query.take).toBeUndefined()
  })

  it("keeps Add product limited to the latest four edited drafts", async () => {
    await getMemberDrafts("recent")
    expect(mocks.drafts).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: "member",
          mode: "member",
          updatedAt: { gt: "createdAt" },
        },
        take: 4,
      }),
    )
  })

  it("does not load private drafts for an inactive account", async () => {
    mocks.activeUser.mockResolvedValueOnce(null)
    expect(await getMemberDrafts("all")).toEqual([])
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
