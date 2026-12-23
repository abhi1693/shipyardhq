// @vitest-environment node
// Run only against a disposable, freshly migrated local *_test database.
import { getDirectoryProducts } from "@/lib/server/search/directory-placement"
import { randomUUID } from "node:crypto"
import { expect, it, describe, vi, afterAll } from "vitest"
import type { Payment } from "dodopayments/resources/payments"
import prisma from "@/lib/prisma"
import {
  changeLaunchDate,
  publishDueLaunches,
} from "@/lib/server/productLaunches"
import { launchDay } from "@/lib/products/launch"
import { beginCheckout } from "@/lib/server/commerce/checkout"
import { reconcileServicePayment } from "@/lib/server/commerce/payments"
import {
  queueCampaign,
  dashboard,
  campaignOptions,
  startCampaign,
} from "@/lib/submissions/campaigns"
import { assistedConsent, type QueueInput } from "@/lib/submissions/input"
import { defaults } from "@/lib/submissions/selection"
import { handleSubmission } from "@/lib/server/commerce/fulfillment"
import {
  getSearchPlacements,
  getPlacements,
  reportPlacement,
} from "@/lib/server/commerce/delivery"
import { startBlog, funded } from "@/lib/blog/store"
import {
  balances,
  productRemovalBlock,
  returnOverdueAds,
} from "@/lib/server/commerce/ledger"
import {
  ownedProducts,
  scheduleAd,
  decideAd,
} from "@/lib/server/commerce/scheduling"
import { defaultCreative, bookingDates } from "@/lib/commerce/creative"

const { testUrl, create, retrieve } = vi.hoisted(() => ({
  testUrl: process.env.COMMERCE_TEST_DATABASE_URL,
  create: vi.fn(),
  retrieve: vi.fn(),
}))
vi.mock("server-only", () => ({}))
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}))
vi.mock("@/lib/cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cache")>()),
  applyCache: vi.fn(),
}))
vi.mock("@/lib/server/search/catalog-products", () => ({
  getIndexedProductSlugs: async () => [],
}))
vi.mock("@/lib/dodo", () => ({
  dodoClient: { products: { retrieve }, checkoutSessions: { create } },
}))
vi.mock("@/lib/prisma", async () => {
  if (!testUrl) return { default: null }
  const u = new URL(testUrl)
  if (
    !["localhost", "127.0.0.1"].includes(u.hostname) ||
    !u.pathname.endsWith("_test") ||
    u.search
  )
    throw Error("Use an isolated local *_test database")
  const { PrismaClient } = await import("@/lib/vendor/prisma/client")
  const { PrismaPg } = await import("@prisma/adapter-pg")
  return {
    default: new PrismaClient({
      adapter: new PrismaPg({ connectionString: testUrl }),
    }),
  }
})
afterAll(async () => {
  await prisma?.$disconnect()
  vi.unstubAllEnvs()
})

describe.skipIf(!testUrl)(
  "Commerce transactions in a disposable Postgres database",
  () => {
    it("publishes and reschedules free launches without billing, once per product and UTC day", async () => {
      const id = randomUUID()
      const owner = await prisma.user.create({
        data: {
          clerkId: id,
          email: id + "@example.org",
          firstName: "Launch",
          lastName: "Maker",
        },
      })
      const category = await prisma.category.create({
        data: { slug: id, name: id, icon: "", description: "" },
      })
      const product = await prisma.product.create({
        data: {
          userId: owner.id,
          categoryId: category.id,
          slug: id,
          name: "Test",
          websiteUrl: "https://" + id + ".example.org",
          status: "draft",
          tagline: "A free launch",
          description: "Developer tools",
          pricingModel: "free",
          type: "saas",
          logo: "/brand.png",
          keywords: [],
          platforms: [],
        },
      })
      const now = new Date()
      const today = launchDay(now)
      const tomorrow = new Date(now.getTime() + 86400000)
      const later = launchDay(new Date(tomorrow.getTime() + 86400000))
      const args = {
        productId: product.id,
        userId: owner.id,
        previous: null,
        day: today,
      }
      expect(await changeLaunchDate({ ...args, userId: randomUUID() })).toEqual(
        { error: "listing_unavailable" },
      )
      expect(await changeLaunchDate(args)).toEqual({ slug: id, launched: true })
      expect(await changeLaunchDate(args)).toEqual({
        error: "launch_day_taken",
      })
      const results = await Promise.all(
        [1, 2].map(() => changeLaunchDate({ ...args, day: later })),
      )
      expect(results).toContainEqual({ slug: id, launched: false })
      expect(results).toContainEqual({ error: "launch_changed" })
      expect(
        await changeLaunchDate({
          ...args,
          previous: later,
          day: launchDay(tomorrow),
        }),
      ).toEqual({ slug: id, launched: false })
      expect(await publishDueLaunches(now)).not.toContain(product.id)
      expect(await publishDueLaunches(tomorrow)).toContain(product.id)
      expect(await publishDueLaunches(tomorrow)).not.toContain(product.id)
      const rows = await prisma.productLaunch.findMany({
        where: { productId: product.id },
        orderBy: { launchDate: "asc" },
      })
      expect(
        rows.map((r) => [r.state, r.isRepeat, launchDay(r.launchDate)]),
      ).toEqual([
        ["launched", false, today],
        ["launched", true, launchDay(tomorrow)],
      ])
      expect(
        await prisma.commerceOrder.count({ where: { userId: owner.id } }),
      ).toBe(0)
    })
    it("delivers mixed orders once, enforces ownership and exclusive inventory and honors reversals", async () => {
      vi.stubEnv("DODO_ENV", "test_mode")
      const id = randomUUID()
      const user = await prisma.user.create({
        data: {
          clerkId: id,
          email: id + "@example.org",
          firstName: "Test",
          lastName: "Maker",
        },
      })
      const category = await prisma.category.create({
        data: { slug: id, name: id, icon: "", description: "" },
      })
      for (const i of [1, 2])
        await prisma.product.create({
          data: {
            userId: user.id,
            categoryId: category.id,
            slug: id + i,
            name: "Test " + i,
            websiteUrl: "https://" + id + i + ".example.org",
            tagline: "An example for developers",
            description: "Developer tools",
            pricingModel: "free",
            type: "saas",
            logo: "/brand.png",
            keywords: [],
            platforms: [],
          },
        })
      const [p, q] = await ownedProducts(user.id)
      const offers = await Promise.all(
        ["billboard", "article", "promoted", "directories"].map((sku) =>
          prisma.commerceOffer.update({
            where: { sku },
            data: { enabled: true, externalId: "pdt_" + sku },
          }),
        ),
      )
      retrieve.mockImplementation((key: string) => ({
        product_id: key,
        price: {
          type: "one_time_price",
          currency: "USD",
          price: offers.find((o) => o.externalId === key)!.priceCents,
        },
      }))
      const session_id = randomUUID()
      create.mockResolvedValue({
        session_id,
        checkout_url: "https://checkout.example.org/",
      })
      const attempt = randomUUID()
      const cart = offers.map((o) => ({
        sku: o.sku,
        quantity:
          o.sku === "article"
            ? 3
            : o.sku === "promoted"
              ? 10
              : o.sku === "directories"
                ? 1
                : 2,
        version: o.version,
      }))
      const session = await beginCheckout(user, cart, attempt)
      expect(session).toEqual({
        url: "https://checkout.example.org/",
        mode: "test",
      })
      const checkout = create.mock.calls[0][0]
      const order = await prisma.commerceOrder.findUniqueOrThrow({
        where: { sessionId: session_id },
      })
      expect(await balances(user.id)).toEqual({})
      const payment = {
        metadata: checkout.metadata,
        checkout_session_id: session_id,
        product_cart: checkout.product_cart,
        currency: "USD",
        total_amount: order.totalCents,
        status: "succeeded",
        payment_id: randomUUID(),
      } as Payment
      await expect(
        reconcileServicePayment({ ...payment, total_amount: 1 }),
      ).rejects.toThrow(/receipt/)
      await expect(
        reconcileServicePayment({ ...payment, checkout_session_id: "another" }),
      ).rejects.toThrow(/receipt/)
      await expect(
        reconcileServicePayment({ ...payment, product_cart: [] }),
      ).rejects.toThrow(/receipt/)
      await Promise.all([
        reconcileServicePayment(payment),
        reconcileServicePayment(payment),
      ])
      expect(await balances(user.id)).toMatchObject({
        billboard: 2,
        article: 3,
        promoted: 10,
        directories: 25,
      })
      const ad = {
        sku: "billboard",
        productId: p.id,
        target: "",
        creative: defaultCreative(p),
        requestId: randomUUID(),
        start: bookingDates(new Date())[1],
      }
      await expect(scheduleAd("other", ad)).rejects.toThrow(/published/)
      await expect(
        scheduleAd(user.id, {
          ...ad,
          creative: {
            ...ad.creative,
            destination: "https://attack.example.org",
          },
        }),
      ).rejects.toThrow(/HTTPS/)
      const [a, b] = await Promise.all([
        scheduleAd(user.id, ad),
        scheduleAd(user.id, ad),
      ])
      expect(a).toEqual(b)
      await expect(
        scheduleAd(user.id, {
          ...ad,
          productId: q.id,
          creative: defaultCreative(q),
          requestId: randomUUID(),
        }),
      ).rejects.toThrow(/taken/)
      expect((await balances(user.id)).billboard).toBe(1)
      const checkRemoval = (owner = user.id) =>
        prisma.$transaction((tx) => productRemovalBlock(tx, p.id, owner))
      expect(await checkRemoval("someone-else")).toBe("Product not found")
      expect(await checkRemoval()).toMatch(/ads/)
      await expect(decideAd(user.id, a, "approve", "")).rejects.toThrow()
      await decideAd("reviewer", a, "approve", "")
      expect(await checkRemoval()).toMatch(/ads/)
      await decideAd(user.id, a, "cancel", "")
      expect(await checkRemoval()).toBeNull()
      expect((await balances(user.id)).billboard).toBe(2)
      const outcomes = await Promise.allSettled(
        [1, 10, 20].map((i) =>
          scheduleAd(user.id, {
            ...ad,
            start: bookingDates(new Date())[i],
            requestId: randomUUID(),
          }),
        ),
      )
      expect(outcomes.filter((o) => o.status === "fulfilled")).toHaveLength(2)
      expect((await balances(user.id)).billboard ?? 0).toBe(0)
      await reconcileServicePayment(
        { ...payment, refund_status: "full" },
        "refund",
      )
      await reconcileServicePayment(payment)
      expect(await balances(user.id)).toEqual({})
      expect(
        await prisma.adCampaign.count({
          where: { productId: p.id, status: { not: "cancelled" } },
        }),
      ).toBe(0)
    }, 20000)
  },
)

async function fixture(services: Record<string, number>) {
  vi.stubEnv("DODO_ENV", "test_mode")
  const id = randomUUID()
  const user = await prisma.user.create({
    data: {
      clerkId: id,
      email: id + "@example.org",
      firstName: "Test",
      lastName: "Founder",
      onboardedAt: new Date(),
    },
  })
  const category = await prisma.category.create({
    data: { slug: id, name: id, icon: "", description: "" },
  })
  for (const i of [1, 2])
    await prisma.product.create({
      data: {
        userId: user.id,
        categoryId: category.id,
        slug: id + i,
        name: "Test " + i,
        websiteUrl: "https://" + id + i + ".example.org",
        tagline: "Uptime monitoring for APIs",
        description: "Developer tools",
        pricingModel: "free",
        type: "saas",
        logo: "/brand.png",
        keywords: ["uptime"],
        platforms: [],
      },
    })
  const [p, q] = await ownedProducts(user.id)
  const offers = await Promise.all(
    Object.keys(services).map((sku) =>
      prisma.commerceOffer.update({
        where: { sku },
        data: { enabled: true, externalId: "pdt_" + sku },
      }),
    ),
  )
  retrieve.mockImplementation((key: string) => ({
    product_id: key,
    price: {
      type: "one_time_price",
      currency: "USD",
      price: offers.find((o) => o.externalId === key)!.priceCents,
    },
  }))
  const session_id = randomUUID()
  create.mockResolvedValue({
    session_id,
    checkout_url: "https://checkout.example.org/",
  })
  const cart = offers.map((o) => ({
    sku: o.sku,
    quantity: services[o.sku],
    version: o.version,
  }))
  await beginCheckout(user, cart, randomUUID())
  const checkout = create.mock.calls.at(-1)![0]
  const order = await prisma.commerceOrder.findUniqueOrThrow({
    where: { sessionId: session_id },
  })
  const payment = {
    metadata: checkout.metadata,
    checkout_session_id: session_id,
    product_cart: checkout.product_cart,
    currency: "USD",
    total_amount: order.totalCents,
    status: "succeeded",
    payment_id: randomUUID(),
  } as Payment
  await reconcileServicePayment(payment)
  return { user, p, q, payment, order }
}

describe.skipIf(!testUrl)("Purchased services on disposable Postgres", () => {
  it("allows weekly articles per product, checks content and cannot double spend", async () => {
    const { user, p, q, payment } = await fixture({ article: 3 })
    const start = () =>
      startBlog(
        user.id,
        p.id,
        "What we learned by redesigning our notification queue",
      )
    const results = await Promise.allSettled([start(), start()])
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1)
    await startBlog(
      user.id,
      q.id,
      "How we tested onboarding with our first paying customers",
    )
    expect(await balances(user.id)).toEqual({ article: 1 })
    await expect(startBlog("other", q.id, "A test")).rejects.toThrow(
      /published/,
    )
    await expect(
      startBlog(user.id, p.id, "A different topic for the same week"),
    ).rejects.toThrow(/seven days/)
    await prisma.blogPost.updateMany({
      where: { productId: p.id },
      data: { createdAt: new Date(Date.now() - 8 * 86400000) },
    })
    await expect(start()).rejects.toThrow(/close/)
    await startBlog(user.id, p.id, "Why we stopped storing failed signups")
    expect(await balances(user.id)).toEqual({})
    await reconcileServicePayment(
      { ...payment, refund_status: "full" },
      "refund",
    )
    expect(
      await prisma.blogPost.count({ where: { productId: p.id, ...funded() } }),
    ).toBe(0)
  }, 20000)

  it("ranks one eligible campaign before pagination without displacing exact matches", async () => {
    const { user, p, q } = await fixture({ search: 2 })
    const category = await prisma.category.create({
      data: {
        name: randomUUID(),
        slug: randomUUID(),
        icon: "",
        description: "",
      },
    })
    await prisma.product.updateMany({
      where: { id: { in: [p.id, q.id] } },
      data: { categoryId: category.id },
    })
    const start = bookingDates(new Date())[3]
    for (const product of [p, q]) {
      const id = await scheduleAd(user.id, {
        sku: "search",
        productId: product.id,
        target: "",
        creative: defaultCreative(product),
        requestId: randomUUID(),
        start,
      })
      await decideAd("reviewer", id, "approve", "")
    }
    await prisma.product.createMany({
      data: Array.from({ length: 50 }, (_, i) => ({
        categoryId: category.id,
        userId: user.id,
        slug: randomUUID(),
        name: "Alpha " + i,
        websiteUrl: "https://" + randomUUID() + ".example.org",
        tagline: "Uptime monitoring for APIs",
        description: "Tools",
        pricingModel: "free" as const,
        type: "saas" as const,
        logo: "/brand.png",
        keywords: ["uptime"],
        platforms: [],
      })),
    })
    const options = {
      query: "uptime",
      sort: "az" as const,
      pageSize: 50,
      categorySlug: category.slug,
    }
    expect((await getDirectoryProducts(options)).priority).toBeUndefined()
    vi.useFakeTimers({ toFake: ["Date"] })
    try {
      vi.setSystemTime(new Date(start))
      const first = await getDirectoryProducts(options)
      const second = await getDirectoryProducts({ ...options, page: 2 })
      expect(first.total).toBe(52)
      expect(first.products).toHaveLength(50)
      expect(second.products).toHaveLength(2)
      expect(first.priority?.slug).toBeDefined()
      expect(first.products[0].slug).toBe(first.priority?.slug)
      expect(second.priority).toBeUndefined()
      expect(
        new Set(
          [...first.products, ...second.products].map((item) => item.slug),
        ).size,
      ).toBe(52)
      expect(
        (await getDirectoryProducts({ ...options, productIds: [q.id] }))
          .priority?.slug,
      ).toBe(q.slug)
      expect(
        (
          await getDirectoryProducts({
            ...options,
            productIds: [first.products[2].id],
          })
        ).priority,
      ).toBeUndefined()
      await prisma.product.update({
        where: { id: first.products[3].id },
        data: { name: "Uptime" },
      })
      expect((await getDirectoryProducts(options)).priority).toBeUndefined()
    } finally {
      vi.useRealTimers()
    }
  }, 20000)

  it("delivers only approved, in-window, relevant search ads and counts a render once", async () => {
    const { user, p, q, payment } = await fixture({ search: 2 })
    const ad = {
      sku: "search",
      productId: p.id,
      target: "",
      creative: defaultCreative(p),
      requestId: randomUUID(),
      start: bookingDates(new Date())[2],
    }
    const id = await scheduleAd(user.id, ad)
    const now = new Date(ad.start)
    expect(await getSearchPlacements([p.slug], now)).toEqual([])
    await decideAd("reviewer", id, "approve", "")
    expect(await getPlacements({ sku: "search" }, now)).toEqual([])
    expect(await getSearchPlacements([q.slug], now)).toEqual([])
    expect(
      await getSearchPlacements([p.slug], new Date(now.getTime() - 1)),
    ).toEqual([])
    const [served] = await getSearchPlacements([p.slug], now)
    expect(served).toMatchObject({ slug: p.slug, name: p.name, id })
    expect(served).not.toHaveProperty("displayKey")
    await Promise.all(
      ["view", "click", "click", "view"].map((event) =>
        reportPlacement({ ...served, event }, now),
      ),
    )
    expect(
      await prisma.adMetric.findMany({ where: { campaignId: id } }),
    ).toEqual([expect.objectContaining({ viewed: true, clicked: true })])
    expect(
      await reportPlacement(
        { ...served, token: served.token.slice(0, -4) + "abba", event: "view" },
        new Date(now.getTime() + 3600000),
      ),
    ).toBe(false)
    await prisma.product.update({
      where: { id: p.id },
      data: { tagline: "Promoting an unrelated site" },
    })
    expect(await getSearchPlacements([p.slug], now)).toEqual([])
    await scheduleAd(user.id, {
      ...ad,
      requestId: randomUUID(),
      productId: q.id,
    })
    expect(await returnOverdueAds(now)).toBe(1)
    expect(await returnOverdueAds(now)).toBe(0)
    expect(await balances(user.id)).toEqual({ search: 1 })
    await reconcileServicePayment(
      { ...payment, refund_status: "full" },
      "refund",
    )
    expect(await getSearchPlacements([p.slug], now)).toEqual([])
    expect(await reportPlacement({ ...served, event: "view" }, now)).toBe(false)
  }, 20000)

  it("requires consent for the reviewed directories, records a receipt and restores unsubmitted units", async () => {
    const { user, p, payment } = await fixture({ directories: 1 })
    const owner = { clerkId: user.clerkId, slug: p.slug }
    const slugs = ["one", "two", "three"].map(
      (name) => name + "-" + randomUUID(),
    )
    for (const slug of slugs)
      await prisma.submissionDirectory.create({
        data: {
          slug,
          status: "published",
          name: slug,
          domain: slug + ".example.org",
          category: "software",
          productTypes: ["saas"],
          summary: "Tools",
          eligibility: "Working software",
          submissionUrl: "https://" + slug + ".example.org/new",
          sourceUrl: "https://" + slug + ".example.org",
          method: "form",
          pricing: "free",
          priceNote: "Free",
          linkNote: "Unknown",
          reciprocal: "none",
          requirements: ["A working website"],
          steps: ["Apply"],
          review: "Manual",
          verifiedAt: new Date(),
          publishedAt: new Date(),
        },
      })
    const { version, items, requestId } = await campaignOptions(prisma, owner)
    const campaignId = await prisma.$transaction((db) =>
      startCampaign(db, owner, {
        requestId,
        productVersion: version,
        tagline: p.tagline,
        description: "Our API monitor",
        preferences: defaults,
        confirmed: true,
        destinations: items
          .filter((i) => slugs.includes(i.slug))
          .map((i) => ({ slug: i.slug, version: i.version })),
      }),
    )
    const campaign = (await dashboard(prisma, owner, campaignId)).campaign!
    expect(await balances(user.id)).toEqual({ directories: 25 })
    const input = {
      campaignId,
      version: campaign.updatedAt.toISOString(),
      targetIds: campaign.targets.map((t) => t.id),
      consent: assistedConsent,
    } as const
    const queue = (request: QueueInput) =>
      prisma.$transaction((tx) => queueCampaign(tx, owner, request), {
        isolationLevel: "Serializable",
      })
    await expect(
      queue({ ...input, targetIds: input.targetIds.slice(0, 1) }),
    ).rejects.toThrow()
    await expect(
      queue({ ...input, consent: "" as typeof assistedConsent }),
    ).rejects.toThrow()
    await queue(input)
    expect(
      await prisma.$transaction((tx) => productRemovalBlock(tx, p.id, user.id)),
    ).toMatch(/directory submissions/)
    await expect(queue(input)).rejects.toThrow()
    expect(await balances(user.id)).toEqual({ directories: 22 })
    const [a, b, c] = campaign.targets
    await expect(
      handleSubmission(user.id, { id: a.id, revision: 1, action: "claim" }),
    ).rejects.toThrow()
    for (const t of [a, b])
      await handleSubmission("reviewer", {
        id: t.id,
        revision: 1,
        action: "claim",
      })
    await expect(
      handleSubmission("other", { id: a.id, revision: 1, action: "claim" }),
    ).rejects.toThrow()
    await expect(
      handleSubmission("reviewer", {
        id: a.id,
        revision: 2,
        action: "submit",
        receipt: "https://" + a.directory.domain + ".example.net/receipt",
      }),
    ).rejects.toThrow()
    const receipt = "https://" + a.directory.domain + "/receipt"
    await handleSubmission("reviewer", {
      id: a.id,
      revision: 2,
      action: "submit",
      receipt,
    })
    await handleSubmission("reviewer", {
      id: b.id,
      revision: 2,
      action: "skip",
    })
    expect(await balances(user.id)).toEqual({ directories: 23 })
    expect(
      (await dashboard(prisma, owner, campaignId)).campaign?.targets[0],
    ).toMatchObject({ receiptUrl: receipt, outcome: "submitted" })
    await reconcileServicePayment(
      { ...payment, refund_status: "full" },
      "refund",
    )
    expect(
      await prisma.submissionTarget.findUnique({ where: { id: c.id } }),
    ).toMatchObject({ execution: "cancelled" })
    await expect(
      handleSubmission("reviewer", { id: c.id, revision: 1, action: "claim" }),
    ).rejects.toThrow()
  }, 20000)
})
