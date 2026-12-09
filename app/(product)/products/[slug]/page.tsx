import { getProductSeoTitle } from "@/lib/seo/editorial-metadata"
import { ProductProfileLayout } from "@/components/templates/public/products/detail/ProductProfileLayout"
import { getCurrentWeeklyLead } from "@/lib/server/homepage/weekly-sponsors"
import type { Metadata } from "next"
import Link from "next/link"
import { preload } from "react-dom"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { JsonLdScript } from "next-seo"
import { BadgeCheck, Link as LinkIcon, PlayCircle, Share2 } from "lucide-react"

import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import ProductDescriptionCard from "@/components/molecules/ProductDescriptionCard"
import { ProductWebsiteLink } from "@/components/molecules/ProductWebsiteLink"
import { ProductMediaGallery } from "@/components/organisms/ProductMediaGallery"
import { ScrollReset } from "@/components/atoms/scroll-reset"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import {
  DetailPromotionSlot,
  SimilarProductsServer,
} from "@/components/templates/public/products/detail/server-components"
import {
  getProductStaticParams,
  getPublicProductMetaBySlug,
  getPublicProductBySlug,
} from "@/actions/public/products/actions"
import {
  BROWSE_PATH,
  HOME_PATH,
  LEADERBOARD_PATH,
  alternativeCategoryPath,
  alternativePath,
  categoryPlatformPath,
  categoryPath,
  categoryPricingPath,
  categoryProductTypePath,
  dailyLeaderboardPath,
  monthlyLeaderboardPath,
  platformPath,
  pricingModelPath,
  productPath,
  productTypePath,
  tagPath,
  usecaseCategoryPath,
  usecasePath,
  usecasePlatformPath,
  usecasePricingPath,
  userPath,
} from "@/lib/routes"
import { siteConfig } from "@/lib/siteConfig"
import { ensureUrlHasSchema } from "@/lib/utils"
import {
  AI_SEARCH_READY_PLAN_FEATURE_KEY,
  BACKLINK_PLAN_FEATURE_KEY,
  BADGE_OPTIONS,
} from "@/lib/constants"
import { hasPlanFeature } from "@/lib/features"
import { buildMetaDescription, buildPageMetadata } from "@/lib/metadata"
import { keywordToSlug } from "@/lib/tags"
import { formatTagLabel } from "@/app/(public)/tags/_utils"
import { buildWebApplicationStructuredData } from "@/lib/seo/web-application"
import { buildMobileApplicationStructuredData } from "@/lib/seo/mobile-application"
import {
  buildProductStructuredData,
  resolveProductOfferFromPricing,
} from "@/lib/seo/product"
import { getPlatformMetaByValue } from "@/lib/platforms/config"
import { pricingModelSlugFromValue } from "@/lib/pricing/models"
import {
  getProductTypeMeta,
  productTypeSlugFromValue,
} from "@/lib/product-types/models"
import { getProductScoreForCurrentWindow } from "@/lib/server/leaderboard/v2"
import { buildSignedImgproxyResponsiveImage } from "@/lib/images/imgproxy"
import { resolveProductCategories } from "@/lib/products/categories"
import {
  PRODUCT_GALLERY_MAIN_IMAGE_DEFAULT_WIDTH,
  PRODUCT_GALLERY_MAIN_IMAGE_QUALITY,
  PRODUCT_GALLERY_MAIN_IMAGE_SIZES,
  PRODUCT_GALLERY_MAIN_IMAGE_WIDTHS,
  type DirectProductGalleryImage,
} from "@/lib/images/product-gallery"

interface ProductPageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  const params = await getProductStaticParams()
  return params
}

export async function generateMetadata(
  props: ProductPageProps,
): Promise<Metadata> {
  const { slug } = await props.params
  await connection()
  const product = await getPublicProductMetaBySlug(slug)
  if (!product) return {}

  const canonicalPath = productPath(slug)
  const description = buildProductDetailMetaDescription(product)

  const pageTitle = getProductSeoTitle({ slug, name: product.name })

  const toAbsoluteImageUrl = (value?: string | null) => {
    if (!value) return null
    const trimmed = value.trim()
    if (!trimmed) return null
    if (trimmed.startsWith("data:")) return trimmed
    if (/^https?:\/\//i.test(trimmed)) return trimmed
    try {
      return new URL(trimmed, siteConfig.url).toString()
    } catch {
      return ensureUrlHasSchema(trimmed)
    }
  }

  const bannerImageUrl = toAbsoluteImageUrl(product.bannerImage)
  const openGraphImages = bannerImageUrl
    ? [
        {
          url: bannerImageUrl,
          alt: `${product.name} preview`,
        },
      ]
    : []

  const twitterImages = bannerImageUrl ? [bannerImageUrl] : []

  const keywords =
    product.keywords
      ?.map((keyword: string) => keyword.trim())
      .filter(Boolean) ?? []

  const metadata = buildPageMetadata({
    title: pageTitle,
    description: description || undefined,
    canonical: canonicalPath,
    openGraph: {
      title: pageTitle,
      url: canonicalPath,
      description,
      ...(openGraphImages.length ? { images: openGraphImages } : {}),
    },
    twitter: {
      title: pageTitle,
      card: "summary_large_image",
      description,
      ...(twitterImages.length ? { images: twitterImages } : {}),
    },
  })

  if (keywords.length) {
    return {
      ...metadata,
      keywords,
    }
  }

  return metadata
}

const PRICING_MODEL_LABELS: Record<string, string> = {
  free: "Free",
  freemium: "Freemium",
  subscription: "Subscription",
  one_time: "One-time",
  custom: "Custom",
}

async function buildDirectInitialGalleryImage(
  originalSrc: string | null,
): Promise<DirectProductGalleryImage | null> {
  const sourceUrl = originalSrc?.trim()
  if (!originalSrc || !sourceUrl) return null

  const signedImage = await buildSignedImgproxyResponsiveImage({
    src: sourceUrl,
    widths: [...PRODUCT_GALLERY_MAIN_IMAGE_WIDTHS],
    defaultWidth: PRODUCT_GALLERY_MAIN_IMAGE_DEFAULT_WIDTH,
    quality: PRODUCT_GALLERY_MAIN_IMAGE_QUALITY,
  })

  if (!signedImage) return null

  return {
    originalSrc,
    sizes: PRODUCT_GALLERY_MAIN_IMAGE_SIZES,
    ...signedImage,
  }
}

function preloadDirectInitialGalleryImage(image: DirectProductGalleryImage) {
  preload(image.src, {
    as: "image",
    imageSrcSet: image.srcSet,
    imageSizes: image.sizes,
    fetchPriority: "high",
  })
}

const BADGE_LOOKUP = BADGE_OPTIONS.reduce(
  (acc, badge) => {
    acc[badge.value] = badge
    return acc
  },
  {} as Record<string, (typeof BADGE_OPTIONS)[number]>,
)

function formatLabel(value: string) {
  return value
    .split(/[_-]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

function formatCurrency(
  amountCents: number,
  currencyCode: string | null | undefined,
) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode || "USD",
      maximumFractionDigits: 2,
    }).format(amountCents / 100)
  } catch {
    return `$${(amountCents / 100).toFixed(2)}`
  }
}

function getPricingModelLabel(value?: string | null) {
  if (!value) return null
  return (
    PRICING_MODEL_LABELS[value as keyof typeof PRICING_MODEL_LABELS] ??
    formatLabel(value)
  )
}

function buildProductDetailMetaDescription(product: {
  name: string
  tagline?: string | null
  description?: string | null
  category?: { name?: string | null } | null
  pricingModel?: string | null
  platforms?: unknown
}) {
  const categoryLabel = product.category?.name?.trim()
  const pricingLabel = getPricingModelLabel(product.pricingModel)
  const platformLabels = Array.isArray(product.platforms)
    ? product.platforms
        .map((platform) =>
          typeof platform === "string"
            ? (getPlatformMetaByValue(platform)?.label ?? formatLabel(platform))
            : null,
        )
        .filter((label): label is string => Boolean(label))
        .slice(0, 2)
    : []
  const platformPhrase = platformLabels.length
    ? ` for ${platformLabels.join(" and ")}`
    : ""
  const pricingPhrase = pricingLabel
    ? ` with ${pricingLabel.toLowerCase()} pricing`
    : ""
  const categoryPhrase = categoryLabel
    ? `a ${categoryLabel} product`
    : "a Shipyard product"
  const fallbackDescription = `${product.name} is ${categoryPhrase}${platformPhrase}${pricingPhrase}. Explore features, pricing, launch details, alternatives, and maker information on Shipyard.`

  return (
    buildMetaDescription(
      product.description,
      product.tagline,
      fallbackDescription,
    ) ?? fallbackDescription
  )
}

type InternalLink = {
  label: string
  href: string
  description: string
}

type InternalLinkGroup = {
  title: string
  links: InternalLink[]
}

function uniqueInternalLinks(links: InternalLink[], limit = 8) {
  const seen = new Set<string>()
  return links
    .filter((link) => {
      if (!link.href || seen.has(link.href)) return false
      seen.add(link.href)
      return true
    })
    .slice(0, limit)
}

function ProductShareMenu({
  productName,
  productTagline,
  shareUrl,
}: {
  productName: string
  productTagline?: string | null
  shareUrl: string
}) {
  const shareText = [productName.trim(), productTagline?.trim()]
    .filter(Boolean)
    .join(" - ")
  const encodedUrl = encodeURIComponent(shareUrl)
  const encodedText = encodeURIComponent(shareText)
  const encodedName = encodeURIComponent(productName)

  const links = [
    {
      label: "Product link",
      href: shareUrl,
      icon: LinkIcon,
    },
    {
      label: "Twitter",
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      icon: Share2,
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: Share2,
    },
    {
      label: "Reddit",
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedName}`,
      icon: Share2,
    },
  ]

  return (
    <details className="group relative">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-[#0051d5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0051d5]/30">
        <Share2 className="h-3.5 w-3.5" aria-hidden />
        <span>Share</span>
      </summary>
      <div className="absolute left-0 top-full z-40 mt-2 w-44 overflow-hidden rounded-lg border border-border bg-white p-1 shadow-lg">
        {links.map(({ label, href, icon: Icon }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-muted"
          >
            <Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
            <span>{label}</span>
          </a>
        ))}
      </div>
    </details>
  )
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params
  await connection()
  const product = await getPublicProductMetaBySlug(slug)
  if (!product) return notFound()

  const [sidebarProduct, leaderboardScore, weeklyLead] = await Promise.all([
    getPublicProductBySlug(slug),
    getProductScoreForCurrentWindow(product.id).catch(() => null),
    getCurrentWeeklyLead(),
  ])
  if (!sidebarProduct) return notFound()

  const canonicalPath = productPath(product.slug)
  const productMetaDescription = buildProductDetailMetaDescription(product)
  const productBreadcrumbs = [
    { name: "Home", path: HOME_PATH },
    { name: "Browse", path: BROWSE_PATH },
    ...(sidebarProduct.category
      ? [
          {
            name: sidebarProduct.category.name,
            path: categoryPath(sidebarProduct.category.slug),
          },
        ]
      : []),
    { name: product.name, path: canonicalPath },
  ]
  const screenshotSources = [
    product.bannerImage,
    ...(product.ProductMedia ?? []).map(
      (media: { imageUrl: string | null }) => media.imageUrl,
    ),
  ].filter((value): value is string => Boolean(value?.trim()))
  const schemaPublishedDateIso =
    product.publishedAt || product.createdAt
      ? new Date(product.publishedAt || product.createdAt).toISOString()
      : undefined
  const updatedDateIso = sidebarProduct.updatedAt
    ? new Date(sidebarProduct.updatedAt).toISOString()
    : undefined
  const ownerName = [
    product.user?.firstName ?? "",
    product.user?.lastName ?? "",
  ]
    .join(" ")
    .trim()
  const productTypeSlug = productTypeSlugFromValue(sidebarProduct?.type)
  const productTypeMeta = productTypeSlug
    ? getProductTypeMeta(productTypeSlug)
    : null
  const productTypeLabel =
    productTypeMeta?.label ??
    (sidebarProduct?.type ? formatLabel(sidebarProduct.type) : null)
  const productTypeHref = productTypeMeta
    ? productTypePath(productTypeMeta.slug)
    : null
  const pricingModelLabel = sidebarProduct?.pricingModel
    ? (PRICING_MODEL_LABELS[
        sidebarProduct.pricingModel as keyof typeof PRICING_MODEL_LABELS
      ] ?? formatLabel(sidebarProduct.pricingModel))
    : null
  const isVerified = Boolean(
    product.verification?.isVerified ??
    sidebarProduct?.verification?.isVerified,
  )
  const hasAiSearchReadyProfile = hasPlanFeature(
    sidebarProduct.plan,
    AI_SEARCH_READY_PLAN_FEATURE_KEY,
  )
  const pricingModelSlug = pricingModelSlugFromValue(
    sidebarProduct?.pricingModel,
  )
  const offer = resolveProductOfferFromPricing({
    pricingModel: sidebarProduct.pricingModel,
    startingPriceCents: sidebarProduct.startingPriceCents,
    currencyCode: sidebarProduct.currencyCode,
  })
  const platformValues = (sidebarProduct.platforms ?? []) as string[]
  const normalizedWebsiteUrl = product.websiteUrl?.trim()
    ? ensureUrlHasSchema(product.websiteUrl.trim())
    : null
  const hasDirectWebsiteLink = Boolean(
    normalizedWebsiteUrl &&
    hasPlanFeature(sidebarProduct.plan, BACKLINK_PLAN_FEATURE_KEY),
  )
  const hasWebPlatform = platformValues.includes("web")
  const mobilePlatforms = platformValues.filter((platform: string) =>
    ["ios", "android"].includes(platform),
  )

  const webApplicationStructuredDataId = new URL(
    `${canonicalPath}#webapplication`,
    siteConfig.url,
  ).toString()
  const mobileApplicationStructuredDataId = new URL(
    `${canonicalPath}#mobileapplication`,
    siteConfig.url,
  ).toString()

  const webApplicationStructuredData = hasWebPlatform
    ? buildWebApplicationStructuredData({
        path: canonicalPath,
        id: webApplicationStructuredDataId,
        name: product.name,
        description: productMetaDescription,
        datePublished: schemaPublishedDateIso,
        dateModified: updatedDateIso,
        operatingSystem: "Web",
        screenshots: screenshotSources,
        offers: offer,
        applicationCategory: productTypeLabel ?? undefined,
      })
    : null

  const mobileOperatingSystems = mobilePlatforms.map((platform) =>
    platform === "ios" ? "iOS" : "Android",
  )

  const mobileApplicationStructuredData = mobileOperatingSystems.length
    ? buildMobileApplicationStructuredData({
        path: canonicalPath,
        id: mobileApplicationStructuredDataId,
        name: product.name,
        description: productMetaDescription,
        datePublished: schemaPublishedDateIso,
        dateModified: updatedDateIso,
        operatingSystem: mobileOperatingSystems,
        screenshots: screenshotSources,
        offers: offer,
      })
    : null

  const productOwner = sidebarProduct.user
  const ownerDisplayName = [productOwner?.firstName, productOwner?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim()
  const makerName = ownerDisplayName || ownerName || null
  const categoryLabel = product.category?.name?.trim() ?? null
  const productCategories = resolveProductCategories(
    sidebarProduct.category,
    sidebarProduct.categories,
  )
  const platformFactLabels = Array.from(
    new Set(
      platformValues
        .map((platform) => {
          const value = String(platform)
          return getPlatformMetaByValue(value)?.label ?? formatLabel(value)
        })
        .filter(Boolean),
    ),
  )
  const productKeywords = Array.from(
    new Set<string>(
      (product.keywords ?? [])
        .map((keyword: string | null) => keyword?.trim())
        .filter((keyword: string | undefined | null): keyword is string =>
          Boolean(keyword),
        ),
    ),
  )
  const productAlternatives = (sidebarProduct.alternatives ?? []).map(
    (alternative) => ({
      name: alternative.name,
      url: alternativePath(alternative.slug),
      image: alternative.logoUrl,
    }),
  )
  const productImageSources = [
    product.logo,
    product.bannerImage,
    ...(product.ProductMedia ?? []).map(
      (media: { imageUrl: string | null }) => media.imageUrl,
    ),
  ].filter((value): value is string => Boolean(value?.trim()))
  const productStructuredDataId = new URL(
    `${canonicalPath}#product`,
    siteConfig.url,
  ).toString()
  const productWebPageId = new URL(
    `${canonicalPath}#webpage`,
    siteConfig.url,
  ).toString()
  const makerEntity = makerName
    ? {
        type: "Person" as const,
        name: makerName,
        ...(productOwner?.id ? { url: userPath(productOwner.id) } : {}),
      }
    : undefined
  const productStructuredData = offer
    ? buildProductStructuredData({
        path: canonicalPath,
        id: productStructuredDataId,
        name: product.name,
        description: productMetaDescription,
        image: productImageSources,
        logo: product.logo ?? undefined,
        category: categoryLabel ?? undefined,
        keywords: productKeywords,
        releaseDate: schemaPublishedDateIso,
        datePublished: schemaPublishedDateIso,
        dateModified: updatedDateIso,
        mainEntityOfPage: productWebPageId,
        creator: makerEntity,
        manufacturer: makerEntity,
        brand: makerEntity,
        sameAs: normalizedWebsiteUrl ? [normalizedWebsiteUrl] : undefined,
        isSimilarTo: productAlternatives,
        additionalProperty: [
          ...(makerName ? [{ name: "Maker", value: makerName }] : []),
          ...(categoryLabel
            ? [{ name: "Category", value: categoryLabel }]
            : []),
          ...(pricingModelLabel
            ? [{ name: "Pricing model", value: pricingModelLabel }]
            : []),
          ...(platformFactLabels.length
            ? [
                {
                  name: "Supported platforms",
                  value: platformFactLabels.join(", "),
                },
              ]
            : []),
          ...(schemaPublishedDateIso
            ? [{ name: "Launch date", value: schemaPublishedDateIso }]
            : []),
          {
            name: "Verified status",
            value: isVerified ? "Verified" : "Not verified",
          },
          ...(hasDirectWebsiteLink
            ? [{ name: "Direct website link", value: "Enabled" }]
            : []),
          ...(hasAiSearchReadyProfile
            ? [{ name: "AI-search ready profile", value: "Enabled" }]
            : []),
          ...(productAlternatives.length
            ? [
                {
                  name: "Alternatives",
                  value: productAlternatives
                    .map((alternative) => alternative.name)
                    .join(", "),
                },
              ]
            : []),
          ...(productKeywords.length
            ? [{ name: "Tags", value: productKeywords.join(", ") }]
            : []),
        ],
        offers: offer,
      })
    : null
  const pageMainEntity = productStructuredData
    ? {
        id: productStructuredDataId,
      }
    : webApplicationStructuredData
      ? {
          id: webApplicationStructuredDataId,
        }
      : mobileApplicationStructuredData
        ? {
            id: mobileApplicationStructuredDataId,
          }
        : undefined

  const primaryUseCaseSlug =
    sidebarProduct.category?.useCases?.[0]?.useCase?.slug ?? null
  const primaryUseCaseLabel =
    sidebarProduct.category?.useCases?.[0]?.useCase?.label ?? null
  const primaryCategorySlug = sidebarProduct.category?.slug ?? null
  const publishedSource = product.publishedAt || product.createdAt
  const publishedLabel = publishedSource
    ? new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(publishedSource))
    : null
  const publishedDateIso = publishedSource
    ? new Date(publishedSource).toISOString()
    : null
  const shareUrl = new URL(canonicalPath, siteConfig.url).toString()
  const startingPrice =
    typeof sidebarProduct?.startingPriceCents === "number"
      ? formatCurrency(
          sidebarProduct.startingPriceCents,
          sidebarProduct.currencyCode,
        )
      : null
  const platformItems = platformValues.map((key) => {
    const meta = getPlatformMetaByValue(key)
    return {
      key,
      label: meta?.label ?? formatLabel(key),
      path: meta ? platformPath(meta.slug) : null,
    }
  })
  const galleryMedia = (product.ProductMedia ?? [])
    .map((item: (typeof product.ProductMedia)[number]) => ({
      id: item.id,
      imageUrl: item.imageUrl,
      altText: item.altText,
    }))
    .filter((item: { imageUrl: string | null }) => Boolean(item.imageUrl))
  const primaryGalleryImage =
    product.bannerImage || galleryMedia[0]?.imageUrl || null
  const directInitialGalleryImage =
    await buildDirectInitialGalleryImage(primaryGalleryImage)
  if (directInitialGalleryImage) {
    preloadDirectInitialGalleryImage(directInitialGalleryImage)
  }
  const activeBadgeDefs = ((sidebarProduct?.badges ?? []) as string[])
    .map((badgeKey) => BADGE_LOOKUP[badgeKey])
    .filter(Boolean)
  const keywordTagItems = productKeywords.map((keyword: string) => {
    const slugValue = keywordToSlug(keyword)
    const formattedLabel = formatTagLabel(keyword)
    return {
      slug: slugValue,
      label: formattedLabel || keyword,
    }
  })
  const normalizedVideoUrl = product.metadata?.videoUrl?.trim()
    ? ensureUrlHasSchema(product.metadata.videoUrl.trim())
    : null
  const websiteHref = normalizedWebsiteUrl
    ? hasDirectWebsiteLink
      ? normalizedWebsiteUrl
      : `/r/${product.slug}`
    : null
  const websiteRel = hasDirectWebsiteLink
    ? "noopener sponsored"
    : "noopener noreferrer"
  const videoHref = normalizedVideoUrl
  const leaderboardRank =
    typeof leaderboardScore?.rank === "number" ? leaderboardScore.rank : null
  const launchDate =
    publishedSource && !Number.isNaN(new Date(publishedSource).getTime())
      ? new Date(publishedSource)
      : null
  const useCaseLinks = uniqueInternalLinks([
    ...(sidebarProduct.category?.useCases ?? [])
      .map((item) => item.useCase)
      .filter((useCase): useCase is { slug: string; label: string } =>
        Boolean(useCase?.slug && useCase?.label),
      )
      .map((useCase) => ({
        label: `Use case: ${useCase.label}`,
        href: usecasePath(useCase.slug),
        description: `Compare products for teams that ${useCase.label.toLowerCase()}, including tools related to ${product.name}.`,
      })),
    ...(primaryUseCaseSlug && primaryCategorySlug && categoryLabel
      ? [
          {
            label: `${categoryLabel} for ${primaryUseCaseLabel ?? "this use case"}`,
            href: usecaseCategoryPath(primaryUseCaseSlug, primaryCategorySlug),
            description: `Narrow the research to ${categoryLabel.toLowerCase()} products for ${primaryUseCaseLabel?.toLowerCase() ?? "this use case"}.`,
          },
        ]
      : []),
  ])
  const platformDirectoryLinks = uniqueInternalLinks(
    platformValues
      .map((platform) => getPlatformMetaByValue(platform))
      .filter(
        (
          platform,
        ): platform is NonNullable<ReturnType<typeof getPlatformMetaByValue>> =>
          Boolean(platform),
      )
      .flatMap((platform) => [
        {
          label: `Platform: ${platform.label}`,
          href: platformPath(platform.slug),
          description: `Browse products that support ${platform.label}, including tools related to ${product.name}.`,
        },
        ...(primaryCategorySlug && categoryLabel
          ? [
              {
                label: `${categoryLabel} for ${platform.label}`,
                href: categoryPlatformPath(primaryCategorySlug, platform.slug),
                description: `Compare ${categoryLabel.toLowerCase()} products that support ${platform.label}.`,
              },
            ]
          : []),
        ...(primaryUseCaseSlug
          ? [
              {
                label: `${platform.label} tools for this use case`,
                href: usecasePlatformPath(primaryUseCaseSlug, platform.slug),
                description: `Compare ${platform.label} products for the same use case as ${product.name}.`,
              },
            ]
          : []),
      ]),
  )
  const pricingDirectoryLinks = uniqueInternalLinks(
    [
      ...(pricingModelSlug && pricingModelLabel
        ? [
            {
              label: `Pricing: ${pricingModelLabel}`,
              href: pricingModelPath(pricingModelSlug),
              description: `Browse products with ${pricingModelLabel.toLowerCase()} pricing, including tools related to ${product.name}.`,
            },
          ]
        : []),
      ...(primaryCategorySlug && categoryLabel && pricingModelSlug
        ? [
            {
              label: `${categoryLabel} with ${pricingModelLabel ?? pricingModelSlug} pricing`,
              href: categoryPricingPath(primaryCategorySlug, pricingModelSlug),
              description: `Compare ${categoryLabel.toLowerCase()} products by pricing model.`,
            },
          ]
        : []),
      ...(primaryUseCaseSlug && pricingModelSlug
        ? [
            {
              label: `${pricingModelLabel ?? pricingModelSlug} tools for this use case`,
              href: usecasePricingPath(primaryUseCaseSlug, pricingModelSlug),
              description: `Compare products for ${primaryUseCaseLabel?.toLowerCase() ?? "this use case"} by pricing model.`,
            },
          ]
        : []),
    ],
    6,
  )
  const taxonomyLinks = uniqueInternalLinks(
    [
      ...productCategories.flatMap((category) =>
        category.slug
          ? [
              {
                label: `More in ${category.name}`,
                href: categoryPath(category.slug),
                description: `Browse more ${category.name.toLowerCase()} products and compare where ${product.name} fits in the category.`,
              },
            ]
          : [],
      ),
      ...(productTypeHref && productTypeLabel
        ? [
            {
              label: `More ${productTypeLabel}`,
              href: productTypeHref,
              description: `Browse more ${productTypeLabel.toLowerCase()} products related to ${product.name}.`,
            },
          ]
        : []),
      ...(primaryCategorySlug && categoryLabel && productTypeMeta
        ? [
            {
              label: `${categoryLabel} ${productTypeLabel ?? productTypeMeta.label}`,
              href: categoryProductTypePath(
                primaryCategorySlug,
                productTypeMeta.slug,
              ),
              description: `Compare ${categoryLabel.toLowerCase()} products by product type.`,
            },
          ]
        : []),
      ...keywordTagItems.map((tag) => ({
        label: `#${tag.label}`,
        href: tagPath(tag.slug),
        description: `Browse products tagged with ${tag.label}.`,
      })),
    ],
    10,
  )
  const alternativeInternalLinks = uniqueInternalLinks(
    sidebarProduct.alternatives.flatMap((alternative) => [
      {
        label: `Compare ${alternative.name} alternatives`,
        href: alternativePath(alternative.slug),
        description: `Use this comparison path when evaluating ${product.name} against ${alternative.name} alternatives.`,
      },
      ...(primaryCategorySlug && categoryLabel
        ? [
            {
              label: `${alternative.name} alternatives in ${categoryLabel}`,
              href: alternativeCategoryPath(
                alternative.slug,
                primaryCategorySlug,
              ),
              description: `Compare ${categoryLabel.toLowerCase()} products people evaluate against ${alternative.name}.`,
            },
          ]
        : []),
    ]),
    8,
  )
  const makerInternalLinks = uniqueInternalLinks(
    productOwner?.id && ownerName
      ? [
          {
            label: `Maker: ${ownerName}`,
            href: userPath(productOwner.id),
            description: `View ${ownerName}'s maker profile and other launches.`,
          },
        ]
      : [],
  )
  const leaderboardInternalLinks = uniqueInternalLinks(
    [
      {
        label: "Current launch leaderboard",
        href: LEADERBOARD_PATH,
        description: "See products currently gaining traction on Shipyard.",
      },
      ...(launchDate
        ? [
            {
              label: "Launch day archive",
              href: dailyLeaderboardPath(
                launchDate.getUTCFullYear(),
                launchDate.getUTCMonth() + 1,
                launchDate.getUTCDate(),
              ),
              description:
                "Check the dated leaderboard archive for this product's launch day.",
            },
            {
              label: "Launch month archive",
              href: monthlyLeaderboardPath(
                launchDate.getUTCFullYear(),
                launchDate.getUTCMonth() + 1,
              ),
              description:
                "Check the monthly leaderboard archive for this product's launch period.",
            },
          ]
        : []),
    ],
    4,
  )
  const similarInternalLinks = uniqueInternalLinks(
    [
      ...(primaryUseCaseSlug
        ? [
            {
              label: "Similar products by use case",
              href: usecasePath(primaryUseCaseSlug),
              description: `Browse more products for ${primaryUseCaseLabel?.toLowerCase() ?? "the same use case"}.`,
            },
          ]
        : []),
      ...productCategories.flatMap((category) =>
        category.slug
          ? [
              {
                label: `Similar ${category.name} products`,
                href: categoryPath(category.slug),
                description: `Browse more products in ${category.name.toLowerCase()} and compare them with ${product.name}.`,
              },
            ]
          : [],
      ),
    ],
    4,
  )
  const internalLinkGroups: InternalLinkGroup[] = [
    {
      title: "Product context",
      links: uniqueInternalLinks([
        ...taxonomyLinks,
        ...makerInternalLinks,
        ...useCaseLinks,
      ]),
    },
    {
      title: "Pricing and platform slices",
      links: uniqueInternalLinks([
        ...pricingDirectoryLinks,
        ...platformDirectoryLinks,
      ]),
    },
    {
      title: "Alternatives and similar launches",
      links: uniqueInternalLinks([
        ...alternativeInternalLinks,
        ...similarInternalLinks,
      ]),
    },
    {
      title: "Leaderboard archives",
      links: leaderboardInternalLinks,
    },
  ].filter((group) => group.links.length)
  const productPromotionSlot = await DetailPromotionSlot({
    currentProductSlug: product.slug,
    weeklyLead,
  })
  const similarProductsContent =
    primaryUseCaseSlug || primaryCategorySlug
      ? await SimilarProductsServer({
          categorySlug: primaryCategorySlug,
          productId: product.id,
          useCaseSlug: primaryUseCaseSlug,
          variant: "compact",
        })
      : null
  return (
    <ProductProfileLayout
      name={product.name}
      category={sidebarProduct.category}
      pathname={canonicalPath}
    >
      <CoreStructuredData
        scriptKeyPrefix={`product-${product.slug}`}
        webPage={{
          path: canonicalPath,
          id: productWebPageId,
          name: product.name,
          description: productMetaDescription,
          keywords: productKeywords,
          datePublished: schemaPublishedDateIso,
          dateModified: updatedDateIso,
          primaryImageOfPage: product.bannerImage ?? product.logo ?? undefined,
          mainEntity: pageMainEntity,
        }}
        breadcrumbs={{
          items: productBreadcrumbs,
          options: { pageUrl: canonicalPath },
        }}
      />
      {productStructuredData ? (
        <JsonLdScript
          data={productStructuredData}
          scriptKey={`product-${product.slug}-product`}
        />
      ) : null}
      {webApplicationStructuredData ? (
        <JsonLdScript
          data={webApplicationStructuredData}
          scriptKey={`product-${product.slug}-webapp`}
        />
      ) : null}
      {mobileApplicationStructuredData ? (
        <JsonLdScript
          data={mobileApplicationStructuredData}
          scriptKey={`product-${product.slug}-mobileapp`}
        />
      ) : null}
      <ScrollReset triggerKey={product.slug} />
      <header className="profile-intro">
        <div className="profile-logo">
          <ProductLogoImage
            src={product.logo}
            name={product.name}
            width={76}
            height={76}
            loading="eager"
          />
        </div>
        <div className="profile-identity">
          <h1>
            {product.name}
            {isVerified && <BadgeCheck aria-label="Verified" />}
          </h1>
          {product.tagline && <p>{product.tagline}</p>}
        </div>
        {websiteHref && (
          <ProductWebsiteLink
            className="profile-visit"
            href={websiteHref}
            productSlug={product.slug}
            trackWithBeacon={hasDirectWebsiteLink}
            rel={websiteRel}
          >
            Visit website
          </ProductWebsiteLink>
        )}
      </header>
      <div className="profile-columns">
        <article className="profile-story">
          <ProductMediaGallery
            bannerImage={product.bannerImage}
            directInitialImage={directInitialGalleryImage}
            media={galleryMedia}
            productName={product.name}
          />
          {product.description?.trim() && (
            <section className="profile-section">
              <h2>About {product.name}</h2>
              <ProductDescriptionCard description={product.description} />
            </section>
          )}
          {similarProductsContent && (
            <section className="profile-section profile-related-section">
              <h2>Related products</h2>
              {similarProductsContent}
            </section>
          )}
          {!!internalLinkGroups.length && (
            <details className="profile-research">
              <summary>Explore related categories and launches</summary>
              <nav aria-label={`Research paths related to ${product.name}`}>
                {internalLinkGroups.map((group) => (
                  <section key={group.title}>
                    <h3>{group.title}</h3>
                    <ul>
                      {group.links.map((link) => (
                        <li key={link.href}>
                          <Link href={link.href} title={link.description}>
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
                {!!keywordTagItems.length && (
                  <section>
                    <h3>Tags</h3>
                    <ul>
                      {keywordTagItems.map((tag) => (
                        <li key={tag.slug}>
                          <Link href={tagPath(tag.slug)}>{tag.label}</Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </nav>
            </details>
          )}
        </article>
        <aside className="profile-side" data-product-sidebar>
          {productPromotionSlot}
          <section className="profile-facts">
            <h2>Launch details</h2>
            <dl>
              {publishedLabel && (
                <div>
                  <dt>Launched</dt>
                  <dd>
                    <time dateTime={publishedDateIso ?? undefined}>
                      {publishedLabel}
                    </time>
                  </dd>
                </div>
              )}
              {!!platformItems.length && (
                <div>
                  <dt>Platform</dt>
                  <dd>
                    {platformItems.map(({ key, label, path }) =>
                      path ? (
                        <Link key={key} href={path}>
                          {label}
                        </Link>
                      ) : (
                        <span key={key}>{label}</span>
                      ),
                    )}
                  </dd>
                </div>
              )}
              {(pricingModelLabel || startingPrice) && (
                <div>
                  <dt>Pricing</dt>
                  <dd>
                    {pricingModelLabel &&
                      (pricingModelSlug ? (
                        <Link href={pricingModelPath(pricingModelSlug)}>
                          {pricingModelLabel}
                        </Link>
                      ) : (
                        pricingModelLabel
                      ))}
                    {startingPrice && <span>From {startingPrice}</span>}
                  </dd>
                </div>
              )}
              {makerName && (
                <div>
                  <dt>Maker</dt>
                  <dd>
                    {productOwner?.id ? (
                      <Link href={userPath(productOwner.id)}>{makerName}</Link>
                    ) : (
                      makerName
                    )}
                  </dd>
                </div>
              )}
              {leaderboardRank !== null && (
                <div>
                  <dt>Global rank</dt>
                  <dd>#{leaderboardRank.toLocaleString("en-US")}</dd>
                </div>
              )}
              {productTypeLabel && (
                <div>
                  <dt>Product type</dt>
                  <dd>
                    {productTypeHref ? (
                      <Link href={productTypeHref}>{productTypeLabel}</Link>
                    ) : (
                      productTypeLabel
                    )}
                  </dd>
                </div>
              )}
              {productCategories.length > 1 && (
                <div>
                  <dt>Categories</dt>
                  <dd>
                    {productCategories.map((c) =>
                      c.slug ? (
                        <Link href={categoryPath(c.slug)} key={c.slug}>
                          {c.name}
                        </Link>
                      ) : (
                        <span key={c.name}>{c.name}</span>
                      ),
                    )}
                  </dd>
                </div>
              )}
              {hasAiSearchReadyProfile && (
                <div>
                  <dt>AI profile</dt>
                  <dd>AI-search ready</dd>
                </div>
              )}
              {!!activeBadgeDefs.length && (
                <div>
                  <dt>Achievements</dt>
                  <dd>
                    {activeBadgeDefs.map((b) => (
                      <span key={b.value}>{b.label}</span>
                    ))}
                  </dd>
                </div>
              )}
              {!!sidebarProduct.alternatives.length && (
                <div>
                  <dt>Alternative to</dt>
                  <dd>
                    {sidebarProduct.alternatives.map((a) => (
                      <Link key={a.id} href={alternativePath(a.slug)}>
                        {a.name}
                      </Link>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </section>
          <div className="profile-actions">
            {videoHref && (
              <a href={videoHref} target="_blank" rel="noopener noreferrer">
                <PlayCircle size={15} aria-hidden /> Watch video
              </a>
            )}
            <ProductShareMenu
              productName={product.name}
              productTagline={product.tagline}
              shareUrl={shareUrl}
            />
          </div>
        </aside>
      </div>
    </ProductProfileLayout>
  )
}
