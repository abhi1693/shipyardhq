import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  protect: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  invalidateArchive: vi.fn(),
  activeUser: vi.fn(),
  persistDns: vi.fn(),
  records: vi.fn(),
  findUnique: vi.fn(),
  draft: vi.fn(),
  transaction: vi.fn(),
  defaultPlan: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error("redirect " + path)
  },
}))
vi.mock("@clerk/nextjs/server", () => ({
  auth: Object.assign(mocks.auth, { protect: mocks.protect }),
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    product: {
      findUnique: mocks.findUnique,
      update: mocks.update,
      delete: mocks.remove,
    },
    productDraft: { findUnique: mocks.draft },
    productVerification: { upsert: mocks.persistDns },
    $transaction: mocks.transaction,
  },
}))
vi.mock("@/lib/server/userStatus", () => ({
  getActiveUserByClerkId: mocks.activeUser,
  INACTIVE_ACCOUNT_MESSAGE: "Inactive account",
}))
vi.mock("@/lib/server/planDefaults", () => ({
  getDefaultPlanWithFeatures: mocks.defaultPlan,
}))
vi.mock("@/lib/server/events", () => ({ dispatchEventAsync: vi.fn() }))
vi.mock("@/lib/server/badges", () => ({}))
vi.mock("@/lib/server/plans", () => ({}))
vi.mock("@/lib/blob", () => ({
  deleteBlob: vi.fn(),
  deleteBlobPrefix: vi.fn(),
  isManagedBlobUrl: vi.fn(),
}))
vi.mock("@/actions/public/leaderboard/actions", () => ({
  invalidateHistoricalPeriodicLeaderboardCache: mocks.invalidateArchive,
}))
vi.mock("@/lib/cache/revalidate", () => ({
  revalidateProducts: vi.fn(),
  revalidateCategories: vi.fn(),
  revalidateProduct: vi.fn(),
  revalidateCategory: vi.fn(),
  revalidateLeaderboard: vi.fn(),
  revalidateMonthlyLeaderboard: vi.fn(),
}))
vi.mock("@/lib/server/homepage/feed", () => ({
  refreshHomepageFeedCache: vi.fn(),
}))
vi.mock("@/lib/server/search/suggestions-cache", () => ({
  invalidateSearchSuggestionsCache: vi.fn(),
}))
vi.mock("@/lib/server/analytics/productAnalytics", () => ({
  invalidateProductAnalyticsRecordCache: vi.fn(),
}))
vi.mock("@/lib/server/dns", () => ({ resolveTxtRecords: mocks.records }))

import {
  checkDomainTxtAction,
  getVerificationRecordAction,
  verifyProductDomainAction,
  createProductAction,
  getProductById,
  getProductForEditWizard,
  updateProductAction,
} from "@/actions/products/actions"

import {
  draftVerificationTxt,
  generateVerificationTxtFromWebsite,
} from "@/lib/products/verification"

const ownerProduct = {
  id: "owned-product",
  userId: "owner",
  planGrants: [],
  _count: { planGrants: 0 },
}
const otherProduct = {
  id: "other-product",
  userId: "someone-else",
  planGrants: [],
}

function productForm(websiteUrl: string) {
  const form = new FormData()
  for (const [key, value] of Object.entries({
    name: "Shipyard",
    tagline: "Launch",
    description: "Discover products",
    websiteUrl,
    logo: "https://shipyardhq.dev/logo.png",
    categoryId: "category",
    type: "saas",
    pricingModel: "free",
  }))
    form.set(key, value)
  return form
}

it("rejects paths on direct product creation before making any database writes", async () => {
  mocks.auth.mockResolvedValue({ userId: "clerk-owner" })
  mocks.activeUser.mockResolvedValue({ id: "owner" })
  expect(
    await createProductAction(productForm("https://shipyardhq.dev/test")),
  ).toMatchObject({
    fieldErrors: { websiteUrl: expect.stringMatching(/without a path/) },
  })
  expect(mocks.transaction).not.toHaveBeenCalled()
})

it("checks for an existing product again at final submission", async () => {
  mocks.auth.mockResolvedValue({ userId: "clerk-owner" })
  mocks.activeUser.mockResolvedValue({ id: "owner" })
  mocks.findUnique.mockResolvedValue(null)
  const create = vi.fn()
  mocks.transaction.mockImplementationOnce((run) =>
    run({
      $executeRaw: vi.fn(),
      product: {
        findMany: async () => [{ websiteUrl: "https://shipyardhq.dev" }],
        create,
      },
    }),
  )
  const form = productForm("https://www.shipyardhq.dev/")
  expect(await createProductAction(form)).toMatchObject({
    fieldErrors: { websiteUrl: expect.stringMatching(/already exists/) },
  })
  expect(create).not.toHaveBeenCalled()
})

it("does not convert or delete a draft that targets another of the member’s drafts", async () => {
  mocks.auth.mockResolvedValue({ userId: "clerk-owner" })
  mocks.activeUser.mockResolvedValue({ id: "owner" })
  mocks.draft.mockResolvedValueOnce({
    id: "first",
    productId: "product",
    updatedAt: new Date(0),
    payload: { websiteUrl: "https://first.example.org" },
  })
  mocks.findUnique.mockResolvedValue(null)
  const create = vi.fn(),
    remove = vi.fn()
  mocks.transaction.mockImplementationOnce((run) =>
    run({
      $executeRaw: vi.fn(),
      $queryRaw: async () => [
        { id: "second", websiteUrl: "https://second.example.org/" },
      ],
      product: { findMany: async () => [], create },
      productDraft: { delete: remove },
    }),
  )
  const values = Object.fromEntries(
    productForm("https://www.second.example.org"),
  )
  await expect(
    createProductAction({
      draftId: "first",
      expectedUpdatedAt: new Date(0).toISOString(),
      values: { ...values, categoryIds: ["category"] },
    }),
  ).resolves.toMatchObject({ existingDraftId: "second" })
  expect(create).not.toHaveBeenCalled()
  expect(remove).not.toHaveBeenCalled()
})

describe.each([getProductById, getProductForEditWizard])(
  "%s resource protection",
  (read) => {
    beforeEach(() => {
      vi.resetAllMocks()
      mocks.protect.mockResolvedValue({ userId: "clerk-owner" })
      mocks.activeUser.mockResolvedValue({ id: "owner" })
      mocks.defaultPlan.mockResolvedValue({ id: "free" })
      mocks.findUnique.mockImplementation(
        async ({ where }) =>
          [ownerProduct, otherProduct].find(
            (product) =>
              product.id === where.id &&
              (!where.userId || product.userId === where.userId),
          ) ?? null,
      )
    })

    it("rejects signed-out calls before reading user or product data", async () => {
      const unauthorized = new Error("NEXT_UNAUTHORIZED")
      mocks.protect.mockRejectedValue(unauthorized)
      await expect(read(ownerProduct.id)).rejects.toBe(unauthorized)
      expect(mocks.activeUser).not.toHaveBeenCalled()
      expect(mocks.findUnique).not.toHaveBeenCalled()
    })

    it("denies suspended or missing accounts without reading products", async () => {
      mocks.activeUser.mockResolvedValue(null)
      await expect(read(ownerProduct.id)).resolves.toBeNull()
      expect(mocks.findUnique).not.toHaveBeenCalled()
    })

    it("does not expose another owner's product when called directly", async () => {
      await expect(read(otherProduct.id)).resolves.toBeNull()
      expect(mocks.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: otherProduct.id, userId: "owner" },
        }),
      )
    })

    it("allows the owner to read their product", async () => {
      await expect(read(ownerProduct.id)).resolves.toMatchObject({
        id: ownerProduct.id,
      })
      expect(mocks.activeUser).toHaveBeenCalledWith("clerk-owner")
    })
  },
)

describe("member referral campaign edits", () => {
  it.each([
    ["new-campaign", "new-campaign", true],
    ["", null, true],
    [null, null, true],
    [undefined, undefined, false],
    ["old-campaign", undefined, false],
  ] as const)(
    "writes %s and expires archived links only for a changed campaign",
    async (utmCampaign, expectedWrite, invalidates) => {
      vi.clearAllMocks()
      mocks.auth.mockResolvedValue({ userId: "clerk-owner" })
      mocks.activeUser.mockResolvedValue({ id: "owner" })
      const current = {
        ...ownerProduct,
        categoryId: "category",
        websiteUrl: "https://example.com/legacy",
        metadata: { utmCampaign: "old-campaign" },
      }
      mocks.findUnique.mockResolvedValue(current)
      mocks.update.mockResolvedValue(current)
      const result = await updateProductAction(current.id, {
        name: "Example",
        categoryId: current.categoryId,
        tagline: "Example",
        description: "Example",
        websiteUrl: current.websiteUrl,
        logo: "",
        type: "saas",
        pricingModel: "free",
        utmCampaign,
      })
      expect(result).toEqual(current)
      expect(
        mocks.update.mock.calls[0][0].data.metadata.upsert.update.utmCampaign,
      ).toBe(expectedWrite)
      expect(mocks.invalidateArchive).toHaveBeenCalledTimes(invalidates ? 1 : 0)
      if (invalidates)
        expect(mocks.update.mock.invocationCallOrder[0]).toBeLessThan(
          mocks.invalidateArchive.mock.invocationCallOrder[0],
        )
    },
  )
})

it("keeps a standalone sponsorship separate from the free listing plan", async () => {
  mocks.protect.mockResolvedValue({ userId: "clerk-owner" })
  mocks.activeUser.mockResolvedValue({ id: "owner" })
  mocks.defaultPlan.mockResolvedValue({ id: "free" })
  mocks.findUnique.mockResolvedValueOnce({
    ...ownerProduct,
    planGrants: [
      {
        id: "spot",
        plan: { slug: "weekly-sponsor", name: "Weekly sponsor", price: 4900 },
      },
    ],
  })
  expect(await getProductById(ownerProduct.id)).toMatchObject({
    plan: { id: "free" },
    sponsorships: [{ id: "spot", name: "Weekly sponsor" }],
  })
})

it.each([
  [null, 0, false],
  ["legacy-subscription", 0, true],
  [null, 1, true],
] as const)(
  "preserves the deletion warning for active subscriptions without returning billing IDs (%s, %i)",
  async (subscriptionId, active, expected) => {
    mocks.protect.mockResolvedValue({ userId: "clerk-owner" })
    mocks.activeUser.mockResolvedValue({ id: "owner" })
    mocks.findUnique.mockResolvedValueOnce({
      ...ownerProduct,
      subscriptionId,
      _count: { planGrants: active },
    })
    const result = await getProductById(ownerProduct.id)
    expect(result).toHaveProperty("hasSubscription", expected)
    expect(result).not.toHaveProperty("subscriptionId")
    expect(result).not.toHaveProperty("_count")
  },
)

it.each([
  [{ slug: "example", userId: "owner" }, "/member/products/example?delete=1"],
  [
    { slug: "example", userId: "other" },
    "/member/products?status=unauthorized",
  ],
  [null, "/member/products?status=not-found"],
] as const)(
  "redirects an old delete link to the correct view without deleting (%s → %s)",
  async (product, path) => {
    const { default: DeletePage } =
      await import("@/app/(member)/member/products/[slug]/delete/page")
    mocks.auth.mockResolvedValue({ userId: "clerk-owner" })
    mocks.activeUser.mockResolvedValue({ id: "owner" })
    mocks.findUnique.mockResolvedValueOnce(product)
    await expect(
      DeletePage({ params: Promise.resolve({ slug: "example" }) }),
    ).rejects.toThrow("redirect " + path)
    expect(mocks.remove).not.toHaveBeenCalled()
  },
)

it("scopes deletion to the current owner and leaves uploads alone on a failed delete", async () => {
  const { deleteProductAction } = await import("@/actions/products/actions")
  const { deleteBlobPrefix } = await import("@/lib/blob")
  mocks.auth.mockResolvedValue({ userId: "clerk-owner" })
  mocks.activeUser.mockResolvedValue({ id: "owner" })
  mocks.remove.mockRejectedValueOnce(new Error("write failed"))
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  try {
    expect(await deleteProductAction("other")).toHaveProperty("error")
    expect(mocks.remove).toHaveBeenCalledWith({
      where: { id: "other", userId: "owner" },
      select: { id: true },
    })
    expect(deleteBlobPrefix).not.toHaveBeenCalled()
  } finally {
    log.mockRestore()
  }
})

it("only purges the deleted listing folder after a successful owner delete", async () => {
  const { deleteProductAction } = await import("@/actions/products/actions")
  const { deleteBlobPrefix } = await import("@/lib/blob")
  mocks.auth.mockResolvedValue({ userId: "clerk-owner" })
  mocks.activeUser.mockResolvedValue({ id: "owner" })
  mocks.remove.mockResolvedValueOnce({ id: "owned-product" })
  expect(await deleteProductAction("owned-product")).toEqual({
    id: "owned-product",
  })
  expect(deleteBlobPrefix).toHaveBeenCalledWith(
    "clerk-owner/products/owned-product/",
  )
  expect(mocks.remove).toHaveBeenCalledBefore(vi.mocked(deleteBlobPrefix))
})

describe("member product updates", () => {
  const fields = {
    name: "Demo",
    categoryId: "category",
    tagline: "Description",
    description: "A public listing",
    websiteUrl: "https://demo.example.org/legacy",
    logo: "https://demo.example.org/logo.svg",
    type: "saas" as const,
    pricingModel: "free" as const,
  }
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.auth.mockResolvedValue({ userId: "clerk-owner" })
    mocks.activeUser.mockResolvedValue({ id: "owner" })
    mocks.findUnique.mockResolvedValue({
      ...ownerProduct,
      ...fields,
      status: "published",
      updatedAt: new Date(5),
    })
  })
  it("rejects stale edits and attempted changes to the locked website or listing status", async () => {
    for (const patch of [
      { expectedUpdatedAt: new Date(1).toISOString() },
      { websiteUrl: "https://new.example.org" },
      { status: "draft" as const },
      { name: "" },
    ]) {
      expect(
        await updateProductAction(ownerProduct.id, { ...fields, ...patch }),
      ).toHaveProperty("error")
    }
    expect(mocks.update).not.toHaveBeenCalled()
  })
  it("rejects stale or unavailable drafts before attempting to create a product", async () => {
    const input = {
      draftId: "mine",
      values: {},
      expectedUpdatedAt: new Date(1).toISOString(),
    }
    mocks.draft
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ updatedAt: new Date(2) })
    expect(await createProductAction(input)).toHaveProperty("error")
    expect(await createProductAction(input)).toMatchObject({
      error: expect.stringContaining("another tab"),
    })
    expect(mocks.draft).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "mine", userId: "owner", mode: "member" },
      }),
    )
    expect(mocks.transaction).not.toHaveBeenCalled()
  })
  it("persists a new primary category without rewriting the same memberships", async () => {
    mocks.findUnique.mockResolvedValueOnce({
      ...ownerProduct,
      ...fields,
      status: "published",
      updatedAt: new Date(5),
      categories: [{ categoryId: "category" }, { categoryId: "second" }],
    })
    mocks.update.mockResolvedValue({ id: "owned-product", slug: "demo" })
    await updateProductAction(ownerProduct.id, {
      ...fields,
      categoryId: "second",
      categoryIds: ["second", "category"],
    })
    expect(mocks.update.mock.calls[0][0].data).toMatchObject({
      categoryId: "second",
      categories: undefined,
      alternatives: undefined,
    })
  })
  it("checks the timestamp on the database write and leaves unaffected relations alone", async () => {
    mocks.update.mockResolvedValue({ id: "owned-product", slug: "demo" })
    await updateProductAction(ownerProduct.id, {
      ...fields,
      expectedUpdatedAt: new Date(5).toISOString(),
    })
    expect(mocks.update.mock.calls[0][0]).toMatchObject({
      where: { id: "owned-product", userId: "owner", updatedAt: new Date(5) },
      data: {
        categories: undefined,
        alternatives: undefined,
        ProductMedia: undefined,
      },
    })
  })
})

describe("listing DNS verification", () => {
  const website = "https://app.example.com"
  const record = generateVerificationTxtFromWebsite(website)
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.auth.mockResolvedValue({ userId: "clerk-owner" })
    mocks.activeUser.mockResolvedValue({ id: "owner" })
    mocks.records.mockResolvedValue([])
  })

  it("uses one value from draft to launch and accepts split TXT records", async () => {
    expect(await getVerificationRecordAction(website + "/")).toBe(record)
    expect(draftVerificationTxt(website + "/", "forged")).toBe(record)
    mocks.records.mockResolvedValueOnce([
      [record.slice(0, 10), record.slice(10)],
    ])
    await expect(checkDomainTxtAction(website + "/")).resolves.toMatchObject({
      success: true,
      expected: record,
    })
    expect(mocks.records).toHaveBeenCalledWith("example.com")
    const legacy = generateVerificationTxtFromWebsite(website + "/")
    expect(draftVerificationTxt(website, legacy)).toBe(legacy)
    expect(draftVerificationTxt("https://other.example.com", legacy)).not.toBe(
      legacy,
    )
    mocks.records.mockResolvedValueOnce([["unrelated"]])
    await expect(
      checkDomainTxtAction(website, "unrelated"),
    ).resolves.toMatchObject({ success: false, expected: record })
  })

  it("skips DNS for invalid websites and unavailable accounts", async () => {
    expect(await checkDomainTxtAction(website + "/path")).toHaveProperty(
      "error",
    )
    expect(await checkDomainTxtAction("localhost")).toHaveProperty("error")
    mocks.auth.mockResolvedValueOnce({ userId: null })
    expect(await checkDomainTxtAction(website)).toHaveProperty("error")
    mocks.activeUser.mockResolvedValueOnce(null)
    expect(await checkDomainTxtAction(website)).toHaveProperty("error")
    mocks.findUnique.mockResolvedValueOnce(null)
    expect(await verifyProductDomainAction("other")).toHaveProperty("error")
    expect(mocks.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "other", userId: "owner" } }),
    )
    expect(mocks.records).not.toHaveBeenCalled()
    expect(mocks.persistDns).not.toHaveBeenCalled()
  })

  it("creates a missing verification for an older listing only after a match", async () => {
    const websiteUrl = website + "/legacy"
    mocks.findUnique.mockResolvedValue({ websiteUrl, verification: null })
    await expect(verifyProductDomainAction("owned")).resolves.toEqual({
      success: false,
    })
    expect(mocks.persistDns).not.toHaveBeenCalled()
    const expected = generateVerificationTxtFromWebsite(websiteUrl)
    mocks.records.mockResolvedValueOnce([[expected]])
    await expect(verifyProductDomainAction("owned")).resolves.toEqual({
      success: true,
    })
    expect(mocks.persistDns).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { productId: "owned" },
        create: expect.objectContaining({
          productId: "owned",
          verificationTxt: expected,
          isVerified: true,
        }),
      }),
    )
  })

  it("keeps an existing record even when the website used a legacy path", async () => {
    mocks.findUnique.mockResolvedValueOnce({
      websiteUrl: website + "/legacy",
      verification: { verificationTxt: "original-record", isVerified: false },
    })
    mocks.records.mockResolvedValueOnce([["original-record"]])
    await expect(verifyProductDomainAction("owned")).resolves.toEqual({
      success: true,
    })
    expect(mocks.persistDns.mock.calls[0][0].update).toEqual({
      isVerified: true,
      verifiedAt: expect.any(Date),
    })
  })
})
