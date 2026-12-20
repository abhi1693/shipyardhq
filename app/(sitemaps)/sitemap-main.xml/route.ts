import { summarizeDirectory } from "@/lib/directories/catalog"
import { getCollections } from "@/lib/directories/collections"
import { getSubmissionDirectories } from "@/lib/server/submissionDirectories"
import { GUIDES } from "@/lib/guides/catalog"
import {
  ALTERNATIVES_PATH,
  ANALYTICS_PATH,
  ABOUT_PATH,
  BROWSE_PATH,
  CATEGORIES_PATH,
  EDITORIAL_POLICY_PATH,
  DIRECTORIES_PATH,
  directoryPath,
  directoryCollectionPath,
  GUIDES_PATH,
  LEADERBOARD_GUIDE_PATH,
  LEADERBOARD_PATH,
  PLATFORMS_PATH,
  ADVERTISE_PATH,
  PRODUCT_TYPES_PATH,
  TAGS_PATH,
  USERS_PATH,
  WHY_SHIPYARD_PATH,
  categoryPath,
  guidePath,
  platformPath,
  pricingModelPath,
  productTypePath,
} from "@/lib/routes"
import { PLATFORM_SLUGS, platformValueFromSlug } from "@/lib/platforms/config"
import {
  PRICING_MODEL_SLUGS,
  pricingModelValueFromSlug,
} from "@/lib/pricing/models"
import {
  PRODUCT_TYPE_SLUGS,
  productTypeValueFromSlug,
} from "@/lib/product-types/models"
import { MIN_INDEXABLE_PRODUCTS } from "@/lib/seo/indexing"
import { getMainSitemapData } from "@/lib/server/sitemap-data"
import { resolveSiteUrl } from "@/lib/siteConfig"
import {
  sitemapChangefreqForAge,
  sitemapResponse,
  urlsetXml,
  type SitemapUrlEntry,
} from "@/lib/sitemap"

const STATIC_ENTRIES = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: BROWSE_PATH, changefreq: "daily", priority: "0.9" },
  { path: LEADERBOARD_PATH, changefreq: "daily", priority: "0.8" },
  { path: CATEGORIES_PATH, changefreq: "weekly", priority: "0.7" },
  { path: ALTERNATIVES_PATH, changefreq: "weekly", priority: "0.65" },
  { path: PLATFORMS_PATH, changefreq: "weekly", priority: "0.6" },
  { path: PRODUCT_TYPES_PATH, changefreq: "weekly", priority: "0.6" },
  { path: USERS_PATH, changefreq: "weekly", priority: "0.6" },
  { path: TAGS_PATH, changefreq: "weekly", priority: "0.6" },
  { path: DIRECTORIES_PATH, changefreq: "weekly", priority: "0.7" },
  { path: GUIDES_PATH, changefreq: "monthly", priority: "0.7" },
  { path: ADVERTISE_PATH, changefreq: "monthly", priority: "0.6" },
  { path: ANALYTICS_PATH, changefreq: "weekly", priority: "0.5" },
  { path: WHY_SHIPYARD_PATH, changefreq: "monthly", priority: "0.55" },
  { path: ABOUT_PATH, changefreq: "yearly", priority: "0.4" },
  { path: EDITORIAL_POLICY_PATH, changefreq: "yearly", priority: "0.4" },
  { path: LEADERBOARD_GUIDE_PATH, changefreq: "yearly", priority: "0.35" },
  { path: "/legal/terms", changefreq: "yearly", priority: "0.3" },
  { path: "/legal/privacy-policy", changefreq: "yearly", priority: "0.3" },
] as const satisfies ReadonlyArray<{
  path: string
  changefreq: SitemapUrlEntry["changefreq"]
  priority: string
}>

function daysSince(value: Date, now: Date) {
  return Math.max(0, Math.floor((now.getTime() - value.getTime()) / 86_400_000))
}

export async function GET() {
  const base = resolveSiteUrl()
  const now = new Date()

  const [{ categories, platforms, pricingModels, productTypes }, directories] =
    await Promise.all([getMainSitemapData(), getSubmissionDirectories()])
  const collections = getCollections(directories.map(summarizeDirectory))

  const entries: SitemapUrlEntry[] = [
    ...STATIC_ENTRIES.map(({ path, changefreq, priority }) => ({
      loc: `${base}${path}`,
      changefreq,
      priority,
    })),
    ...collections.map((c) => ({
      loc: base + directoryCollectionPath(c.slug),
      changefreq: "weekly" as const,
      priority: "0.65",
    })),
    ...directories.map(({ slug, updatedAt, ratings }) => ({
      lastmod: new Date(
        Math.max(updatedAt.getTime(), ratings[0]?.measuredOn.getTime() ?? 0),
      ).toISOString(),
      loc: base + directoryPath(slug),
      changefreq: "monthly" as const,
      priority: "0.6",
    })),
    ...GUIDES.map(({ slug, updatedAt }) => ({
      lastmod: updatedAt,
      loc: `${base}${guidePath(slug)}`,
      changefreq: "monthly" as const,
      priority: "0.65",
    })),
    ...PLATFORM_SLUGS.filter((slug) =>
      platforms.includes(platformValueFromSlug(slug)),
    ).map((slug) => ({
      loc: `${base}${platformPath(slug)}`,
      changefreq: "weekly" as const,
      priority: "0.55",
    })),
    ...PRICING_MODEL_SLUGS.filter((slug) =>
      pricingModels.some((value) => value === pricingModelValueFromSlug(slug)),
    ).map((slug) => ({
      loc: `${base}${pricingModelPath(slug)}`,
      changefreq: "weekly" as const,
      priority: "0.55",
    })),
    ...PRODUCT_TYPE_SLUGS.filter((slug) =>
      productTypes.some((value) => value === productTypeValueFromSlug(slug)),
    ).map((slug) => ({
      loc: `${base}${productTypePath(slug)}`,
      changefreq: "weekly" as const,
      priority: "0.55",
    })),
    ...categories
      .filter(
        (category) =>
          category._count.productAssignments >= MIN_INDEXABLE_PRODUCTS,
      )
      .flatMap((category): SitemapUrlEntry[] => {
        const age = daysSince(category.updatedAt, now)
        return [
          {
            loc: `${base}${categoryPath(category.slug)}`,
            lastmod: category.updatedAt,
            changefreq: sitemapChangefreqForAge(age),
            priority: age <= 60 ? "0.65" : "0.55",
          },
          {
            loc: `${base}/trends/categories/${category.slug}`,
            lastmod: category.updatedAt,
            changefreq: "daily",
            priority: "0.5",
          },
        ]
      }),
  ]

  return sitemapResponse(urlsetXml(entries))
}
