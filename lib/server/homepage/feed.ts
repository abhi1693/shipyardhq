// Internal queries shared by routes and the worker; never expose as Server Actions.
import prisma from "@/lib/prisma"
import { LEADERBOARD_SCORING_VERSION } from "@/lib/server/leaderboard/scoring"
import { launchedBetween } from "@/lib/server/leaderboard/windows"
import { Prisma } from "@/lib/vendor/prisma/client"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import {
  HOMEPAGE_FEED_PAGE_SIZE,
  HOMEPAGE_INITIAL_FEED_PAGE_SIZE,
} from "@/lib/homepage/feed-constants"
import {
  HOMEPAGE_WINDOW_PERIOD_ORDER,
  isHomepageLaunchPeriod,
  type HomepageLaunchPeriod,
} from "@/lib/homepage/launch-periods"
import type { HomepageFeedView } from "@/lib/homepage/feed-views"
import type { ProductCardVariant } from "@/types/product-card"
import type { ProductInterestSignals } from "@/types/product-interest"
import {
  getProductInterestSignalsMap,
  type ProductRef,
} from "@/lib/server/analytics/productInterest"
import { hasEditorPickBadge } from "@/lib/products/badges"
import { stableUnitInterval } from "@/lib/stable-random"
import {
  buildCacheKey,
  cacheGetOrSet,
  invalidateCacheByPrefix,
} from "@/lib/server/cache"
import { resolveCacheTtl } from "@/lib/server/cache/ttl"
import { revalidateHomepage } from "@/lib/cache/revalidate"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"
import {
  resolveProductCategories,
  type ProductCategorySummary,
} from "@/lib/products/categories"

const HOMEPAGE_FEED_POOL_LIMIT = 200
const HOMEPAGE_ROTATION_SEED = "homepage-organic-rotation"
const HOMEPAGE_FEED_CACHE_VERSION = "v8"
const HOMEPAGE_FEED_POOL_CACHE_VERSION = "v8"
const HOMEPAGE_FEED_CACHE_PREFIX = buildCacheKey("homepage", "feed")
const HOMEPAGE_FEED_CACHE_TTL_SECONDS = resolveCacheTtl("slow")

const homepageFeedSelect = {
  id: true,
  slug: true,
  name: true,
  logo: true,
  tagline: true,
  pricingModel: true,
  startingPriceCents: true,
  currencyCode: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,

  verification: {
    select: {
      isVerified: true,
    },
  },
  category: {
    select: {
      name: true,
      slug: true,
    },
  },
  categories: {
    orderBy: [{ createdAt: "asc" }, { categoryId: "asc" }],
    take: 3,
    select: {
      category: {
        select: {
          name: true,
          slug: true,
        },
      },
    },
  },
  ProductBadge: {
    select: {
      badge: true,
      expiresAt: true,
    },
  },
} satisfies Prisma.ProductSelect

type HomepageFeedProduct = Prisma.ProductGetPayload<{
  select: typeof homepageFeedSelect
}>

export interface HomepageFeedItem {
  id: string
  slug: string
  name: string
  logo: string
  tagline: string
  pricingModel?: "free" | "freemium" | "subscription" | "one_time" | "custom"
  startingPriceCents?: number | null
  currencyCode?: string | null
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
  badges: string[]
  category: string | null
  categorySlug: string | null
  categories: ProductCategorySummary[]
  updatesCount?: number
  isVerified: boolean
  variant?: ProductCardVariant
  interest?: ProductInterestSignals | null
  shuffleRank: number
}

export interface HomepageFeedPageResult {
  items: HomepageFeedItem[]
  page: number
  pageSize: number
  hasMore: boolean
  nextPage: number | null
  launchPeriod?: HomepageLaunchPeriod | null
}

type HomepageLaunchWindow = "all" | "week" | "homepage"
type RefreshHomepageFeedCacheOptions = {
  revalidateNextCache?: boolean
}

type FeedItemBuildContext = {
  interestByProductId?: Map<string, ProductInterestSignals>
  now: Date
}

interface HomepageWeekFeedPools {
  generatedAt: string
  dateKey: string
  today: HomepageFeedItem[]
  yesterday: HomepageFeedItem[]
  thisWeek: HomepageFeedItem[]
  lastWeek: HomepageFeedItem[]
  thisMonth: HomepageFeedItem[]
  previousMonth: HomepageFeedItem[]
  thisYear: HomepageFeedItem[]
}

interface GetHomepageFeedPageParams {
  page?: number
  pageSize?: number
  excludeProductIds?: string[]
  launchWindow?: HomepageLaunchWindow
  launchPeriod?: HomepageLaunchPeriod | null
}

interface GetHomepageFeedViewParams extends GetHomepageFeedPageParams {
  view?: HomepageFeedView
}

function normalizePage(value: unknown, fallback: number) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  if (parsed <= 0) return fallback
  return Math.floor(parsed)
}

function normalizePageSize(value: unknown, fallback: number) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  if (parsed <= 0) return fallback
  const clamped = Math.min(Math.floor(parsed), 50)
  return clamped > 0 ? clamped : fallback
}

function startOfUtcDayDate(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  )
}

function startOfUtcWeekDate(date: Date) {
  const start = startOfUtcDayDate(date)
  const day = start.getUTCDay()
  const daysSinceMonday = day === 0 ? 6 : day - 1
  return addUtcDaysDate(start, -daysSinceMonday)
}

function startOfUtcMonthDate(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1))
}

function startOfPreviousUtcMonthDate(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 1, 1))
}

function startOfUtcYearDate(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
}

function addUtcDaysDate(date: Date, days: number) {
  const nextDate = new Date(date)
  nextDate.setUTCDate(nextDate.getUTCDate() + days)
  return nextDate
}

function buildHomepageLaunchPeriodDefinitions(now: Date) {
  const startToday = startOfUtcDayDate(now)
  const startTomorrow = addUtcDaysDate(startToday, 1)
  const startYesterday = addUtcDaysDate(startToday, -1)
  const startThisWeek = startOfUtcWeekDate(now)
  const startLastWeek = addUtcDaysDate(startThisWeek, -7)
  const startThisMonth = startOfUtcMonthDate(now)
  const startPreviousMonth = startOfPreviousUtcMonthDate(now)
  const startThisYear = startOfUtcYearDate(now)

  return {
    today: { gte: startToday, lt: startTomorrow },
    yesterday: { gte: startYesterday, lt: startToday },
    thisWeek: { gte: startThisWeek, lt: startYesterday },
    lastWeek: { gte: startLastWeek, lt: startThisWeek },
    thisMonth: { gte: startThisMonth, lt: startLastWeek },
    previousMonth: { gte: startPreviousMonth, lt: startThisMonth },
    thisYear: { gte: startThisYear, lt: startPreviousMonth },
  }
}

function hasValidReleaseWindow({ gte, lt }: { gte: Date; lt: Date }) {
  return gte.getTime() < lt.getTime()
}

function getHomepageFeedOrderBy(): Prisma.ProductOrderByWithRelationInput[] {
  return [
    { publishedAt: { sort: "desc", nulls: "last" } },
    { createdAt: "desc" },
    { analytics: { upvotes: "desc" } },
  ]
}

function mapProductToFeedItem(
  product: HomepageFeedProduct,
  now: Date,
  interestByProductId?: Map<string, ProductInterestSignals>,
): HomepageFeedItem {
  const activeBadges =
    product.ProductBadge?.filter(
      (badge) => !badge.expiresAt || badge.expiresAt > now,
    ).map((badge) => badge.badge) ?? []

  const variant: ProductCardVariant = hasEditorPickBadge(activeBadges)
    ? "promoted"
    : "default"
  const shuffleKey = now.toISOString().slice(0, 10)

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    logo: product.logo,
    tagline: product.tagline ?? "",
    pricingModel: product.pricingModel,
    startingPriceCents: product.startingPriceCents,
    currencyCode: product.currencyCode,
    publishedAt: product.publishedAt?.toISOString() ?? null,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
    badges: activeBadges,
    category: product.category?.name ?? null,
    categorySlug: product.category?.slug ?? null,
    categories: resolveProductCategories(product.category, product.categories),
    isVerified: Boolean(product.verification?.isVerified),
    variant,
    interest: interestByProductId?.get(product.id) ?? null,
    shuffleRank: stableUnitInterval(`${shuffleKey}:${product.id}`),
  }
}

async function buildFeedItemsFromProducts(
  products: HomepageFeedProduct[],
  now = new Date(),
): Promise<HomepageFeedItem[]> {
  if (products.length === 0) {
    return []
  }

  const context = await resolveFeedItemBuildContext(products, now)

  return buildFeedItemsFromProductsWithContext(products, context)
}

async function resolveFeedItemBuildContext(
  products: HomepageFeedProduct[],
  now = new Date(),
): Promise<FeedItemBuildContext> {
  const uniqueProducts = Array.from(
    products
      .reduce((map, product) => {
        map.set(product.id, {
          id: product.id,
          slug: product.slug,
        })
        return map
      }, new Map<string, ProductRef>())
      .values(),
  )
  const interestMap = await getProductInterestSignalsMap({
    products: uniqueProducts,
  })

  return {
    interestByProductId: interestMap,
    now,
  }
}

function buildFeedItemsFromProductsWithContext(
  products: HomepageFeedProduct[],
  context: FeedItemBuildContext,
): HomepageFeedItem[] {
  return products.map((product) =>
    mapProductToFeedItem(product, context.now, context.interestByProductId),
  )
}

async function buildFeedItemsFromProductGroups(
  productGroups: HomepageFeedProduct[][],
  now = new Date(),
): Promise<HomepageFeedItem[][]> {
  const products = productGroups.flat()
  if (products.length === 0) {
    return productGroups.map(() => [])
  }

  const context = await resolveFeedItemBuildContext(products, now)

  return productGroups.map((group) =>
    buildFeedItemsFromProductsWithContext(group, context),
  )
}

interface GetOrderedHomepageFeedParams extends GetHomepageFeedPageParams {
  now: Date
  orderBy: Prisma.ProductOrderByWithRelationInput[]
  where?: Prisma.ProductWhereInput
  rotate?: boolean
}

function getShuffleDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10)
}

function getRotatedOffset(total: number, seed: string) {
  if (total <= 0) return 0
  return Math.floor(stableUnitInterval(seed) * total)
}

function buildHomepageWeekFeedPoolsCacheKey(date = new Date()) {
  return buildCacheKey(
    "homepage",
    "feed",
    "pools",
    HOMEPAGE_FEED_POOL_CACHE_VERSION,
    getShuffleDateKey(date),
  )
}

function getUniqueFeedItems(items: HomepageFeedItem[]) {
  const seen = new Set<string>()
  const uniqueItems: HomepageFeedItem[] = []

  for (const item of items) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    uniqueItems.push(item)
  }

  return uniqueItems
}

function ensurePageIncludesPeriodItem(
  pageItems: HomepageFeedItem[],
  periodItems: HomepageFeedItem[],
) {
  if (periodItems.length === 0) return pageItems

  const pageIds = new Set(pageItems.map((item) => item.id))
  if (periodItems.some((item) => pageIds.has(item.id))) {
    return pageItems
  }

  const periodItem = periodItems.find((item) => !pageIds.has(item.id))
  if (!periodItem) return pageItems

  return [...pageItems, periodItem]
}

async function getHomepageWeekFeedPoolsImpl(
  now = new Date(),
): Promise<HomepageWeekFeedPools> {
  const launchPeriods = buildHomepageLaunchPeriodDefinitions(now)
  const organicBaseWhere = buildPublicDiscoveryProductWhere()
  const findOrganicProductsForWindow = async (window: {
    gte: Date
    lt: Date
  }) => {
    if (!hasValidReleaseWindow(window)) {
      return []
    }
    const launches = await prisma.productLaunch.findMany({
      where: {
        state: "launched",
        launchDate: window,
        product: organicBaseWhere,
      },
      orderBy: [{ launchDate: "desc" }, { launchedAt: "desc" }, { id: "asc" }],
      distinct: ["productId"],
      take: HOMEPAGE_FEED_POOL_LIMIT,
      select: { launchedAt: true, product: { select: homepageFeedSelect } },
    })
    return launches.flatMap(({ product, launchedAt }) =>
      product ? [{ ...product, publishedAt: launchedAt }] : [],
    )
  }

  const [
    todayProducts,
    yesterdayProducts,
    thisWeekProducts,
    lastWeekProducts,
    thisMonthProducts,
    previousMonthProducts,
    thisYearProducts,
  ] = await Promise.all([
    findOrganicProductsForWindow(launchPeriods.today),
    findOrganicProductsForWindow(launchPeriods.yesterday),
    findOrganicProductsForWindow(launchPeriods.thisWeek),
    findOrganicProductsForWindow(launchPeriods.lastWeek),
    findOrganicProductsForWindow(launchPeriods.thisMonth),
    findOrganicProductsForWindow(launchPeriods.previousMonth),
    findOrganicProductsForWindow(launchPeriods.thisYear),
  ])

  const [
    today,
    yesterday,
    thisWeek,
    lastWeek,
    thisMonth,
    previousMonth,
    thisYear,
  ] = await buildFeedItemsFromProductGroups(
    [
      todayProducts,
      yesterdayProducts,
      thisWeekProducts,
      lastWeekProducts,
      thisMonthProducts,
      previousMonthProducts,
      thisYearProducts,
    ],
    now,
  )

  return {
    generatedAt: now.toISOString(),
    dateKey: getShuffleDateKey(now),
    today: getUniqueFeedItems(today),
    yesterday: getUniqueFeedItems(yesterday),
    thisWeek: getUniqueFeedItems(thisWeek),
    lastWeek: getUniqueFeedItems(lastWeek),
    thisMonth: getUniqueFeedItems(thisMonth),
    previousMonth: getUniqueFeedItems(previousMonth),
    thisYear: getUniqueFeedItems(thisYear),
  }
}

async function getHomepageWeekFeedPools() {
  const now = new Date()
  const cacheKey = buildHomepageWeekFeedPoolsCacheKey(now)

  return cacheGetOrSet({
    key: cacheKey,
    ttlSeconds: HOMEPAGE_FEED_CACHE_TTL_SECONDS,
    loader: () => getHomepageWeekFeedPoolsImpl(now),
    onError: (error) => {
      console.error("[homepage] failed to use Redis week feed pool cache", {
        cacheKey,
        error,
      })
    },
  })
}

async function getHomepageWeekFeedPageFromPools({
  page = 1,
  pageSize = HOMEPAGE_FEED_PAGE_SIZE,
  excludeProductIds = [],
  launchPeriod,
  launchWindow,
}: GetHomepageFeedPageParams): Promise<HomepageFeedPageResult> {
  const safePage = normalizePage(page, 1)
  const safePageSize = normalizePageSize(pageSize, HOMEPAGE_FEED_PAGE_SIZE)
  const organicStartIndex = (safePage - 1) * safePageSize
  const pools = await getHomepageWeekFeedPools()
  const excludedIds = new Set(excludeProductIds.filter(Boolean))
  const withoutExcludedItems = (items: HomepageFeedItem[]) =>
    excludedIds.size ? items.filter((item) => !excludedIds.has(item.id)) : items
  const todayItems = withoutExcludedItems(pools.today)
  const yesterdayItems = withoutExcludedItems(pools.yesterday)
  const thisWeekItems = withoutExcludedItems(pools.thisWeek)
  const lastWeekItems = withoutExcludedItems(pools.lastWeek)
  const thisMonthItems = withoutExcludedItems(pools.thisMonth)
  const previousMonthItems = withoutExcludedItems(pools.previousMonth)
  const thisYearItems = withoutExcludedItems(pools.thisYear)
  const recentThirdPeriodItems =
    [
      thisWeekItems,
      lastWeekItems,
      thisMonthItems,
      previousMonthItems,
      thisYearItems,
    ].find((items) => items.length > 0) ?? []
  const recentItems = getUniqueFeedItems([
    ...todayItems,
    ...yesterdayItems,
    ...recentThirdPeriodItems,
  ])
  const periodItems: Record<HomepageLaunchPeriod, HomepageFeedItem[]> = {
    recent: recentItems,
    lastWeek: lastWeekItems,
    thisMonth: thisMonthItems,
    previousMonth: previousMonthItems,
    thisYear: thisYearItems,
  }
  const selectedPeriod =
    launchPeriod && isHomepageLaunchPeriod(launchPeriod)
      ? launchPeriod
      : recentItems.length > 0
        ? "recent"
        : (HOMEPAGE_WINDOW_PERIOD_ORDER.find(
            (period) => periodItems[period].length > 0,
          ) ?? "recent")
  const organicItems =
    launchWindow === "week"
      ? getUniqueFeedItems([
          ...todayItems,
          ...yesterdayItems,
          ...thisWeekItems,
        ]).filter(
          (item) =>
            (item.publishedAt ?? item.createdAt) >=
            startOfUtcWeekDate(new Date(pools.generatedAt)).toISOString(),
        )
      : getUniqueFeedItems(periodItems[selectedPeriod])

  if (organicStartIndex >= organicItems.length) {
    return {
      items: [],
      page: safePage,
      pageSize: safePageSize,
      hasMore: false,
      nextPage: null,
      launchPeriod: selectedPeriod,
    }
  }

  let organicPageItems = organicItems.slice(
    organicStartIndex,
    organicStartIndex + safePageSize,
  )
  if (
    launchWindow !== "week" &&
    selectedPeriod === "recent" &&
    safePage === 1
  ) {
    organicPageItems = ensurePageIncludesPeriodItem(
      organicPageItems,
      recentThirdPeriodItems,
    )
  }
  const hasMore =
    organicStartIndex + organicPageItems.length < organicItems.length

  return {
    items: organicPageItems,
    page: safePage,
    pageSize: safePageSize,
    hasMore,
    nextPage: hasMore ? safePage + 1 : null,
    launchPeriod: selectedPeriod,
  }
}

async function findRotatedProducts({
  where,
  orderBy,
  start,
  take,
  total,
}: {
  where: Prisma.ProductWhereInput
  orderBy: Prisma.ProductOrderByWithRelationInput[]
  start: number
  take: number
  total: number
}) {
  if (take <= 0 || total <= 0) return []

  const firstTake = Math.min(take, total - start)
  const overflowTake = take - firstTake
  const firstPage = await prisma.product.findMany({
    where,
    orderBy,
    skip: start,
    take: firstTake,
    select: homepageFeedSelect,
  })

  if (overflowTake <= 0) return firstPage

  const wrappedPage = await prisma.product.findMany({
    where,
    orderBy,
    skip: 0,
    take: overflowTake,
    select: homepageFeedSelect,
  })

  return [...firstPage, ...wrappedPage]
}

async function getOrderedHomepageFeedPage({
  orderBy,
  where,
  page = 1,
  pageSize = HOMEPAGE_FEED_PAGE_SIZE,
  excludeProductIds = [],
  rotate = false,
  now,
}: GetOrderedHomepageFeedParams): Promise<HomepageFeedPageResult> {
  const safePage = normalizePage(page, 1)
  const safePageSize = normalizePageSize(pageSize, HOMEPAGE_FEED_PAGE_SIZE)

  const baseWhere = buildPublicDiscoveryProductWhere()
  const excludeWhere: Prisma.ProductWhereInput | null = excludeProductIds.length
    ? { id: { notIn: excludeProductIds.filter(Boolean) } }
    : null
  const combinedWhere =
    where && Object.keys(where).length > 0
      ? { AND: [baseWhere, where, ...(excludeWhere ? [excludeWhere] : [])] }
      : excludeWhere
        ? { AND: [baseWhere, excludeWhere] }
        : baseWhere

  const total = await prisma.product.count({ where: combinedWhere })
  const absoluteStart = (safePage - 1) * safePageSize

  if (total <= 0 || absoluteStart >= total) {
    return {
      items: [],
      page: safePage,
      pageSize: safePageSize,
      hasMore: false,
      nextPage: null,
      launchPeriod: null,
    }
  }

  const take = Math.min(safePageSize, total - absoluteStart)
  const products = rotate
    ? await findRotatedProducts({
        where: combinedWhere,
        orderBy,
        start:
          (getRotatedOffset(
            total,
            [HOMEPAGE_ROTATION_SEED, getShuffleDateKey(), safePageSize].join(
              ":",
            ),
          ) +
            absoluteStart) %
          total,
        take,
        total,
      })
    : await prisma.product.findMany({
        where: combinedWhere,
        orderBy,
        skip: absoluteStart,
        take,
        select: homepageFeedSelect,
      })

  const items = await buildFeedItemsFromProducts(products, now)
  const hasMore = absoluteStart + items.length < total

  return {
    items,
    page: safePage,
    pageSize: safePageSize,
    hasMore,
    nextPage: hasMore ? safePage + 1 : null,
    launchPeriod: null,
  }
}

export async function getHomepageNewFeedPage(
  params: GetHomepageFeedPageParams = {},
): Promise<HomepageFeedPageResult> {
  const { page, pageSize, excludeProductIds = [], launchWindow } = params

  if (launchWindow === "week" || launchWindow === "homepage") {
    return getHomepageWeekFeedPageFromPools(params)
  }

  return getOrderedHomepageFeedPage({
    page,
    pageSize,
    excludeProductIds,
    orderBy: getHomepageFeedOrderBy(),
    now: new Date(),
  })
}
function buildHomepageFeedCacheKey(params: GetHomepageFeedViewParams = {}) {
  const page = normalizePage(params.page, 1)
  const pageSize = normalizePageSize(params.pageSize, HOMEPAGE_FEED_PAGE_SIZE)
  const view = params.view ?? "new"
  const launchWindow = params.launchWindow ?? "all"
  const launchPeriod = params.launchPeriod ?? "auto"
  const excluded =
    params.excludeProductIds?.filter(Boolean).sort().join(",") || "none"

  return buildCacheKey(
    "homepage",
    "feed",
    HOMEPAGE_FEED_CACHE_VERSION,
    getShuffleDateKey(),
    view,
    launchWindow,
    launchPeriod,
    excluded,
    page,
    pageSize,
  )
}

export async function getHomepageFeedView(
  params: GetHomepageFeedViewParams = {},
): Promise<HomepageFeedPageResult> {
  const cacheKey = buildHomepageFeedCacheKey(params)

  return cacheGetOrSet({
    key: cacheKey,
    ttlSeconds: HOMEPAGE_FEED_CACHE_TTL_SECONDS,
    loader: () => getHomepageNewFeedPage(params),
    onError: (error) => {
      console.error("[homepage] failed to use Redis feed cache", {
        cacheKey,
        error,
      })
    },
  })
}

export async function invalidateHomepageFeedCache() {
  return invalidateCacheByPrefix({
    keyPrefix: HOMEPAGE_FEED_CACHE_PREFIX,
    onError: (error) => {
      console.error("[homepage] failed to invalidate Redis feed cache", {
        cachePrefix: HOMEPAGE_FEED_CACHE_PREFIX,
        error,
      })
    },
  })
}

export async function refreshHomepageFeedCache(
  options: RefreshHomepageFeedCacheOptions = {},
) {
  const { revalidateNextCache = true } = options
  const invalidation = await invalidateHomepageFeedCache()
  if (revalidateNextCache) {
    revalidateHomepage("revalidate")
  }
  const [weekInitialPage, weekApiPage, allInitialPage] = await Promise.all([
    getHomepageFeedView({
      page: 1,
      pageSize: HOMEPAGE_INITIAL_FEED_PAGE_SIZE,
      view: "new",
      launchWindow: "homepage",
    }),
    getHomepageFeedView({
      page: 1,
      pageSize: HOMEPAGE_FEED_PAGE_SIZE,
      view: "new",
      launchWindow: "homepage",
    }),
    getHomepageFeedView({
      page: 1,
      pageSize: HOMEPAGE_INITIAL_FEED_PAGE_SIZE,
      view: "new",
      launchWindow: "all",
    }),
  ])

  return {
    success: true,
    invalidation,
    warmed: {
      weekInitialPageItems: weekInitialPage.items.length,
      weekApiPageItems: weekApiPage.items.length,
      allInitialPageItems: allInitialPage.items.length,
    },
  }
}

// A product can appear again in a later edition without changing its original publication.
export async function getLaunchEdition(week: string) {
  const start = new Date(week)
  const end = addUtcDaysDate(start, 7)
  const now = new Date()
  const [rows, products] = await Promise.all([
    prisma.$queryRaw<{ id: string; launchedAt: Date; relaunch: boolean }[]>`
      SELECT l."productId" AS id, l."launchedAt", l."isRepeat" AS relaunch
      FROM (
        SELECT DISTINCT ON ("productId") "productId", "launchDate", "launchedAt", "isRepeat"
        FROM "ProductLaunch"
        WHERE state = 'launched' AND "productId" IS NOT NULL
          AND "launchDate" >= ${start}::date AND "launchDate" < ${end}::date
        ORDER BY "productId", "launchedAt" DESC
      ) l
      LEFT JOIN "LeaderboardRun" board
        ON board."periodStart" = ${start} AND board."periodEnd" = ${end}
        AND board.status = 'finalized' AND board."scoringVersion" = ${LEADERBOARD_SCORING_VERSION}
      LEFT JOIN "ProductLeaderboardScore" standing
        ON standing."runId" = board.id AND standing."productId" = l."productId"
      ORDER BY l."launchDate" DESC, standing.rank ASC NULLS LAST, l."launchedAt" DESC, l."productId" ASC
    `,
    prisma.product.findMany({
      where: buildPublicDiscoveryProductWhere(launchedBetween(start, end)),
      select: {
        id: true,
        slug: true,
        name: true,
        tagline: true,
        logo: true,
        pricingModel: true,
        startingPriceCents: true,
        currencyCode: true,
        publishedAt: true,
        createdAt: true,
        category: homepageFeedSelect.category,
        categories: homepageFeedSelect.categories,
        ProductBadge: {
          where: { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
          select: { badge: true },
        },
      },
    }),
  ])
  const byId = new Map(products.map((product) => [product.id, product]))
  return rows.flatMap(({ id, launchedAt, relaunch }) => {
    const product = byId.get(id)
    if (!product) return []
    return [
      {
        id,
        slug: product.slug,
        name: product.name,
        tagline: product.tagline,
        logo: product.logo,
        pricingModel: product.pricingModel,
        startingPriceCents: product.startingPriceCents,
        currencyCode: product.currencyCode,
        publishedAt: product.publishedAt?.toISOString(),
        launchedAt: launchedAt.toISOString(),
        relaunch,
        createdAt: product.createdAt.toISOString(),
        categories: resolveProductCategories(
          product.category,
          product.categories,
        ),
        isEditorPick: hasEditorPickBadge(
          product.ProductBadge.map(({ badge }) => badge),
        ),
      },
    ]
  })
}

export async function getPreviousEditionPreview(week: string) {
  "use cache"
  applyCache([TAGS.homepage, TAGS.products, TAGS.categories], DEFAULT_TTL.fast)
  const end = new Date(week)
  const start = addUtcDaysDate(end, -7)
  const products = await prisma.$queryRaw<
    {
      slug: string
      name: string
      logo: string
      category: string
      total: number
    }[]
  >`
    SELECT p.slug, p.name, p.logo, c.name AS category, (count(*) OVER ())::int AS total
    FROM (
      SELECT "productId", max("launchedAt") AS "launchedAt" FROM "ProductLaunch"
      WHERE state = 'launched' AND "launchDate" >= ${start}::date AND "launchDate" < ${end}::date
      GROUP BY "productId"
    ) l
    JOIN "Product" p ON p.id = l."productId"
    JOIN "Category" c ON c.id = p."categoryId"
    WHERE p.status = 'published'
    ORDER BY l."launchedAt" DESC, p.id ASC
    LIMIT 3
  `
  return products.length
    ? {
        week: start.toISOString().slice(0, 10),
        count: products[0].total,
        products,
      }
    : null
}

export async function getLatestLaunchDate(before = new Date()) {
  const latest = await prisma.productLaunch.findFirst({
    where: {
      state: "launched",
      launchedAt: { lt: before },
      product: buildPublicDiscoveryProductWhere(),
    },
    orderBy: [{ launchDate: "desc" }, { launchedAt: "desc" }],
    select: { launchedAt: true },
  })
  return latest?.launchedAt ?? null
}

// A quiet week can follow a gap of several editions. Only show the most
// recent public appearance of each product, outside the weekly ranking.
export async function getRecentLaunches(before: string) {
  return prisma.$queryRaw<
    {
      slug: string
      name: string
      logo: string
      tagline: string | null
      launchedAt: Date
    }[]
  >`
    SELECT p.slug, p.name, p.logo, p.tagline, recent."launchedAt"
    FROM (
      SELECT "productId", max("launchedAt") AS "launchedAt"
      FROM "ProductLaunch"
      WHERE state = 'launched' AND "launchDate" < ${new Date(before)}::date
        AND "launchedAt" IS NOT NULL
      GROUP BY "productId"
    ) recent
    JOIN "Product" p ON p.id = recent."productId"
    WHERE p.status = 'published'
    ORDER BY recent."launchedAt" DESC, p.id ASC
    LIMIT 6
  `
}
