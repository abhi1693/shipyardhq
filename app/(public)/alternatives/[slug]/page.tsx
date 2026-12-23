import { Disclosure } from "@/components/atoms/disclosure"
import { directoryPath } from "@/lib/directory-url"
import { robotsForInventoryCount } from "@/lib/seo/indexing"
import { getAlternativeSeoDescription } from "@/lib/seo/editorial-metadata"
import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"
import { JsonLdScript } from "next-seo"

import {
  getAlternativeDetail,
  getAlternativesWithCounts,
} from "@/actions/public/alternatives/actions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/atoms/avatar"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"
import { TaxonomyListing } from "@/components/templates/public/common/TaxonomyListing"
import {
  PSEO_PRODUCT_SLICE_PAGE_SIZE,
  getProductSlicePayload,
  parsePseoSearchParams,
  type PseoSearchParams,
} from "@/lib/pseo/product-slices"
import { resolveTaxonomyReferenceDateIso } from "@/components/templates/public/common/TaxonomyProductRows"
import { buildPageMetadata } from "@/lib/metadata"
import { ALTERNATIVES_PATH, HOME_PATH, alternativePath } from "@/lib/routes"
import { buildFaqStructuredData } from "@/lib/seo/faq"
import { buildProductListItem } from "@/lib/seo/product-list"
import { siteConfig } from "@/lib/siteConfig"

interface AlternativeDetailPageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<PseoSearchParams>
}

export async function generateStaticParams() {
  const alternatives = await getAlternativesWithCounts()

  return alternatives.map((alternative) => ({
    slug: alternative.slug,
  }))
}

export async function generateMetadata({
  params,
  searchParams,
}: AlternativeDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  const alternative = await getAlternativeDetail(slug)

  if (!alternative) notFound()
  const parsed = parsePseoSearchParams(await searchParams)
  const productsSummary = await getProductSlicePayload({
    filters: { alternativeSlug: slug },
    parsed,
  })
  const linkedCount = productsSummary.total
  const title =
    linkedCount > 0
      ? `Top ${linkedCount} ${alternative.name} Alternatives & Competitors`
      : `Best ${alternative.name} Alternatives & Competitors`

  const description = getAlternativeSeoDescription({
    slug,
    name: alternative.name,
    count: linkedCount,
  })
  const canonical = directoryPath(alternativePath(slug), parsed)

  const keywordPhrases = [
    `best ${alternative.name} alternatives`,
    `${alternative.name} competitors`,
    `top tools like ${alternative.name}`,
    `${alternative.name} replacement software`,
    `${alternative.name} alternative platforms`,
    `${alternative.name} competitor comparison`,
  ]

  const metadata = buildPageMetadata({
    title,
    description,
    section: "Alternatives",
    canonical,
    openGraph: {
      url: canonical,
      title,
      description,
    },
    twitter: {
      title,
      description,
    },
  })

  return {
    ...metadata,
    keywords: keywordPhrases,
    robots: robotsForInventoryCount(linkedCount),
  }
}

export default function AlternativeDetailPage(
  props: AlternativeDetailPageProps,
) {
  return (
    <Suspense fallback={<TaxonomyDetailSkeleton />}>
      <AlternativeDetailPageContent {...props} />
    </Suspense>
  )
}

async function AlternativeDetailPageContent({
  params,
  searchParams,
}: AlternativeDetailPageProps) {
  const { slug } = await params

  const alternative = await getAlternativeDetail(slug)
  if (!alternative) {
    notFound()
  }

  const parsed = parsePseoSearchParams(await searchParams)
  const productsPage = await getProductSlicePayload({
    filters: { alternativeSlug: alternative.slug },
    parsed,
  })
  const referenceDateIso = resolveTaxonomyReferenceDateIso(
    productsPage.products,
  )
  const description =
    alternative.description?.trim() ||
    `Compare products listed as alternatives to ${alternative.name}.`

  const alternativeUrl = new URL(
    directoryPath(alternativePath(alternative.slug), parsed),
    siteConfig.url,
  ).toString()
  const websiteUrl = alternative.websiteUrl?.trim()

  const itemListElements = productsPage.products
    .slice(0, 20)
    .map((product, index) =>
      buildProductListItem({
        product,
        position: (parsed.page - 1) * PSEO_PRODUCT_SLICE_PAGE_SIZE + index + 1,
        siteUrl: siteConfig.url,
      }),
    )

  const seoKeywords = [
    `best ${alternative.name} alternatives`,
    `top ${alternative.name} competitors`,
    `tools like ${alternative.name}`,
    `${alternative.name} replacement software`,
    `${alternative.name} alternative platforms`,
    `${alternative.name} similar products`,
  ]

  const structuredDescription =
    productsPage.total > 0
      ? `Compare the top ${productsPage.total} ${alternative.name} alternatives, competitors, and similar tools Shipyard makers rely on.`
      : `Explore curated ${alternative.name} competitors, similar tools, and replacement platforms.`

  const topProductNames = productsPage.products
    .slice(0, 3)
    .map((product) => product.name)
    .filter(Boolean)
  const comparisonFaqs = [
    {
      question: `What are the best alternatives to ${alternative.name}?`,
      answer:
        topProductNames.length > 0
          ? `Shipyard currently maps ${productsPage.total} ${alternative.name} alternatives, including ${topProductNames.join(", ")}. Browse the full list to compare launch traction, positioning, and product details.`
          : `Shipyard is curating ${alternative.name} alternatives as makers submit relevant products and competitors.`,
    },
    {
      question: `How does Shipyard compare ${alternative.name} competitors?`,
      answer: `Shipyard groups products by their alternative mapping, launch metadata, categories, maker-submitted descriptions, and discovery signals so founders can scan comparable products quickly.`,
    },
    {
      question: `Can I submit an alternative to ${alternative.name}?`,
      answer: `Yes. Makers can submit a product to Shipyard, add the relevant alternative mapping, and use promotion tiers when they want extra launch reach.`,
    },
  ]
  const faqStructuredData = buildFaqStructuredData(comparisonFaqs, {
    pageUrl: alternativePath(alternative.slug),
  })
  const itemListData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${alternativeUrl}#itemlist`,
    name: `Products like ${alternative.name}`,
    description: structuredDescription,
    numberOfItems: productsPage.total,
    itemListOrder:
      parsed.sort === "az"
        ? "https://schema.org/ItemListOrderAscending"
        : "https://schema.org/ItemListOrderDescending",
    itemListElement: itemListElements,
  }
  const collectionPageData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${alternativeUrl}#collection`,
    name:
      productsPage.total > 0
        ? `Top ${productsPage.total} ${alternative.name} Alternatives & Competitors`
        : `Best ${alternative.name} Alternatives & Competitors`,
    url: alternativeUrl,
    description: structuredDescription,
    inLanguage: "en-US",
    keywords: seoKeywords.join(", "),
    alternateName: `Best ${alternative.name} alternatives and competitors`,
    about: {
      "@type": "Thing",
      name: alternative.name,
      ...(websiteUrl ? { url: websiteUrl } : {}),
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      "@id": `${siteConfig.url}#organization`,
      url: siteConfig.url,
      logo: {
        "@type": "ImageObject",
        url: new URL(siteConfig.ogImage, siteConfig.url).toString(),
      },
    },
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntityOfPage: alternativeUrl,
    ...(referenceDateIso ? { dateModified: referenceDateIso } : {}),
    mainEntity: { "@id": `${alternativeUrl}#itemlist` },
    hasPart: faqStructuredData.mainEntity.length
      ? { "@id": `${alternativeUrl}#faq` }
      : undefined,
  }

  return (
    <TaxonomyListing
      carbonPathname={alternativePath(alternative.slug)}
      title={`${alternative.name} alternatives`}
      description={description}
      icon={
        <AlternativeIcon
          name={alternative.name}
          logoUrl={alternative.logoUrl}
        />
      }
      scope={{ alternative: alternative.slug }}
      parsed={parsed}
      total={productsPage.total}
      products={productsPage.products}
      priority={productsPage.priority}
      hasMore={productsPage.hasMore}
      afterFeed={
        <section>
          <h2>Comparing {alternative.name} alternatives</h2>
          {comparisonFaqs.map((faq) => (
            <Disclosure key={faq.question} summary={faq.question}>
              <p>{faq.answer}</p>
            </Disclosure>
          ))}
        </section>
      }
      feedTestId="alternative-feed-section"
      structuredData={
        <>
          <CoreStructuredData
            scriptKeyPrefix={`alternative-${alternative.slug}`}
            webPage={{
              path: alternativePath(alternative.slug),
              name:
                productsPage.total > 0
                  ? `Top ${productsPage.total} ${alternative.name} Alternatives & Competitors`
                  : `Best ${alternative.name} Alternatives & Competitors`,
              description: structuredDescription,
              keywords: seoKeywords,
            }}
            breadcrumbs={{
              items: [
                { name: "Home", path: HOME_PATH },
                { name: "Alternatives", path: ALTERNATIVES_PATH },
                {
                  name: `${alternative.name} Alternatives`,
                  path: alternativePath(alternative.slug),
                },
              ],
            }}
          />
          <JsonLdScript
            data={collectionPageData}
            scriptKey={`alternative-${alternative.slug}-collection-jsonld`}
          />
          <JsonLdScript
            data={itemListData}
            scriptKey={`alternative-${alternative.slug}-itemlist-jsonld`}
          />
          <JsonLdScript
            data={faqStructuredData}
            scriptKey={`alternative-${alternative.slug}-faq-jsonld`}
          />
        </>
      }
    />
  )
}

function AlternativeIcon({
  name,
  logoUrl,
}: {
  name: string
  logoUrl?: string | null
}) {
  return (
    <Avatar className="h-10 w-10 rounded-md bg-white">
      {logoUrl ? <AvatarImage src={logoUrl} alt={`${name} logo`} /> : null}
      <AvatarFallback className="rounded-md text-sm font-semibold uppercase text-[#0b1c30]">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  )
}

function getInitials(name: string) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((segment) => segment.charAt(0).toUpperCase())
    .join("")
    .slice(0, 2)

  return letters || "ALT"
}
