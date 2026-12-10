import { getPublicUseCasesWithCounts } from "@/actions/public/use-cases/actions"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import prisma from "@/lib/prisma"
import type { Platform } from "@/lib/vendor/prisma/client"
import {
  buildPublicDiscoverySqlFilter,
  buildPublicDiscoveryProductWhere,
} from "@/lib/products/public-discovery"

const SITEMAP_DATA_TTL = DEFAULT_TTL.slowest

export async function getMainSitemapCategories() {
  "use cache"
  applyCache([TAGS.categories, TAGS.products], SITEMAP_DATA_TTL)

  return prisma.category.findMany({
    select: {
      slug: true,
      updatedAt: true,
      _count: {
        select: {
          productAssignments: {
            where: { product: buildPublicDiscoveryProductWhere() },
          },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  })
}

export async function getMainSitemapData() {
  "use cache"
  applyCache([TAGS.categories, TAGS.products, TAGS.useCases], SITEMAP_DATA_TTL)
  const where = buildPublicDiscoveryProductWhere()
  const [categories, useCases, platformRows, pricingRows, typeRows] =
    await Promise.all([
      getMainSitemapCategories(),
      getPublicUseCasesWithCounts(),
      prisma.$queryRaw<
        { platform: Platform }[]
      >`SELECT DISTINCT unnest(p.platforms) AS platform FROM "Product" p WHERE p.status='published' ${buildPublicDiscoverySqlFilter("p")}`,
      prisma.product.groupBy({ by: ["pricingModel"], where }),
      prisma.product.groupBy({ by: ["type"], where }),
    ])

  return {
    categories,
    useCases,
    platforms: platformRows.map((row) => row.platform),
    pricingModels: pricingRows.map((row) => row.pricingModel),
    productTypes: typeRows.map((row) => row.type),
  }
}

export async function getMakerSitemapCount() {
  "use cache"
  applyCache([TAGS.users, TAGS.products], SITEMAP_DATA_TTL)
  return prisma.user.count({
    where: { products: { some: buildPublicDiscoveryProductWhere() } },
  })
}

export async function getMakerSitemapChunk(skip: number, take: number) {
  "use cache"
  applyCache([TAGS.users, TAGS.products], SITEMAP_DATA_TTL)
  return prisma.user.findMany({
    where: { products: { some: buildPublicDiscoveryProductWhere() } },
    select: { id: true },
    orderBy: { id: "asc" },
    skip,
    take,
  })
}

export async function getProductSitemapStats() {
  "use cache"
  applyCache([TAGS.products], SITEMAP_DATA_TTL)

  const where = buildPublicDiscoveryProductWhere()
  const [total, latest] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findFirst({
      where,
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    }),
  ])

  return {
    total,
    lastUpdated: latest?.updatedAt ?? null,
  }
}

export async function getProductSitemapChunk(offset: number, limit: number) {
  "use cache"
  applyCache([TAGS.products], SITEMAP_DATA_TTL)

  const safeOffset = Math.max(0, Math.trunc(offset))
  const safeLimit = Math.max(1, Math.trunc(limit))

  return prisma.product.findMany({
    where: buildPublicDiscoveryProductWhere(),
    select: { id: true, slug: true, updatedAt: true, publishedAt: true },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    skip: safeOffset,
    take: safeLimit,
  })
}

export async function getAlternativeSitemapStats() {
  "use cache"
  applyCache([TAGS.alternativeProducts, TAGS.products], SITEMAP_DATA_TTL)
  const where = { products: { some: buildPublicDiscoveryProductWhere() } }

  const [total, latest] = await Promise.all([
    prisma.alternativeProduct.count({ where }),
    prisma.alternativeProduct.findFirst({
      where,
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    }),
  ])

  return {
    total,
    lastUpdated: latest?.updatedAt ?? null,
  }
}

export async function getAlternativeSitemapChunk(
  offset: number,
  limit: number,
) {
  "use cache"
  applyCache([TAGS.alternativeProducts, TAGS.products], SITEMAP_DATA_TTL)
  const where = { products: { some: buildPublicDiscoveryProductWhere() } }

  const safeOffset = Math.max(0, Math.trunc(offset))
  const safeLimit = Math.max(1, Math.trunc(limit))

  return prisma.alternativeProduct.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    select: { slug: true, updatedAt: true, createdAt: true },
    skip: safeOffset,
    take: safeLimit,
  })
}
