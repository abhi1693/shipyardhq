import type { Prisma } from "@/lib/vendor/prisma/client"

import prisma from "@/lib/prisma"
import {
  buildCacheKey,
  cacheHit,
  cacheMiss,
  invalidateCacheByPrefix,
} from "@/lib/server/cache"
import { resolveCacheTtl } from "@/lib/server/cache/ttl"

const productAnalyticsSelect = {
  id: true,
  name: true,
  slug: true,
  status: true,
  publishedAt: true,
  tagline: true,
  bannerImage: true,
  analytics: { select: { websiteClicks: true } },
} satisfies Prisma.ProductSelect

export type ProductAnalyticsRecord = Prisma.ProductGetPayload<{
  select: typeof productAnalyticsSelect
}>
export async function getProductAnalyticsRecord(id: string) {
  const cacheKey = buildCacheKey("analytics", "productAnalytics", "v7", id)
  const cacheTtlSeconds = resolveCacheTtl("fast")

  const cachedRecord = await cacheHit<ProductAnalyticsRecord | null>({
    key: cacheKey,
    onError: (error) => {
      console.error("[analytics] failed to read product analytics cache", {
        productId: id,
        cacheKey,
        error,
      })
    },
  })

  if (cachedRecord) {
    return cachedRecord
  }

  const record = await prisma.product.findUnique({
    where: { id },
    select: productAnalyticsSelect,
  })
  if (record) {
    await cacheMiss({
      key: cacheKey,
      value: record,
      ttlSeconds: cacheTtlSeconds,
      onError: (error) => {
        console.error("[analytics] failed to cache product analytics", {
          productId: id,
          cacheKey,
          error,
        })
      },
    })
  }

  return record
}

export async function invalidateProductAnalyticsRecordCache(
  productId: string,
  reason = "manual",
) {
  return invalidateCacheByPrefix({
    keyPrefix: buildCacheKey("analytics", "productAnalytics", "v7", productId),
    onError: (error) => {
      console.error(
        "[analytics] failed to invalidate product analytics cache",
        {
          productId,
          reason,
          error,
        },
      )
    },
  })
}
