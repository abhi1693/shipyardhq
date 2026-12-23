import { Disclosure } from "@/components/atoms/disclosure"
import { directoryPath } from "@/lib/directory-url"
import {
  PSEO_PRODUCT_SLICE_PAGE_SIZE,
  type ProductSlicePayload,
} from "@/lib/pseo/product-slices"
import Link from "next/link"
import { Compass } from "lucide-react"

import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import type { ProductCardBase } from "@/components/molecules/ProductCard"
import {
  TaxonomyListing,
  type DirectoryScope,
} from "@/components/templates/public/common/TaxonomyListing"
import { buildProductListItem } from "@/lib/seo/product-list"
import { formatTagLabel } from "@/app/(public)/tags/_utils"
import { keywordToSlug } from "@/lib/tags"
import {
  alternativeCategoryPath,
  alternativePath,
  categoryPath,
  categoryPlatformPath,
  categoryPricingPath,
  categoryProductTypePath,
  pricingModelPath,
  productTypePath,
  tagPath,
} from "@/lib/routes"
import { getPlatformMetaByValue } from "@/lib/platforms/config"
import { pricingModelSlugFromValue } from "@/lib/pricing/models"
import { resolveProductCategories } from "@/lib/products/categories"
import { productTypeSlugFromValue } from "@/lib/product-types/models"
import {
  buildDirectoryFaq,
  type ParsedPseoSearchParams,
} from "@/lib/pseo/product-slices"

type BreadcrumbItem = {
  name: string
  path: string
}

type RelatedLink = {
  label: string
  href: string
  description?: string
}

type LinkGroup = {
  title: string
  links: RelatedLink[]
}

type ProductSlicePageProps = {
  title: string
  description: string
  pagePath: string
  scriptKeyPrefix: string
  breadcrumbs: BreadcrumbItem[]
  relatedLinks?: RelatedLink[]
  products: ProductCardBase[]
  priority?: ProductSlicePayload["priority"]
  total: number
  hasMore: boolean
  parsed: ParsedPseoSearchParams
  searchParams: DirectoryScope
  itemListName: string
  itemListDescription: string
  faqQualifier: string
}

function buildRelatedLinks({
  breadcrumbs,
  relatedLinks,
}: {
  breadcrumbs: BreadcrumbItem[]
  relatedLinks?: RelatedLink[]
}) {
  const explicitLinks = relatedLinks ?? []
  const breadcrumbLinks = breadcrumbs.slice(1, -1).map((item) => ({
    label: item.name,
    href: item.path,
    description: `Browse the parent ${item.name.toLowerCase()} directory.`,
  }))

  const seen = new Set<string>()
  return [...explicitLinks, ...breadcrumbLinks].filter((link) => {
    if (!link.href || seen.has(link.href)) return false
    seen.add(link.href)
    return true
  })
}

function uniqueLinks(links: RelatedLink[], limit = 8) {
  const seen = new Set<string>()
  return links
    .filter((link) => {
      if (!link.href || seen.has(link.href)) return false
      seen.add(link.href)
      return true
    })
    .slice(0, limit)
}

function buildProductAlternativeLinks(products: ProductCardBase[]) {
  return uniqueLinks(
    products.flatMap((product) =>
      (product.alternatives ?? []).map((alternative) => ({
        label: `${alternative.name} alternatives`,
        href: alternativePath(alternative.slug),
        description: `Compare products positioned around ${alternative.name}.`,
      })),
    ),
    6,
  )
}

function buildProductTagLinks(products: ProductCardBase[]) {
  return uniqueLinks(
    products.flatMap((product) =>
      (product.keywords ?? [])
        .map((keyword) => keyword.trim())
        .filter(Boolean)
        .map((keyword) => {
          const slug = keywordToSlug(keyword)
          return {
            label: formatTagLabel(keyword) || keyword,
            href: tagPath(slug),
            description: `Browse products tagged with ${formatTagLabel(keyword) || keyword}.`,
          }
        }),
    ),
    8,
  )
}

function buildAdjacentFilterLinks({
  products,
  searchParams,
}: {
  products: ProductCardBase[]
  searchParams: ProductSlicePageProps["searchParams"]
}) {
  const links: RelatedLink[] = []

  for (const product of products.slice(0, 8)) {
    const productCategories = resolveProductCategories(
      product.category,
      product.categories,
    )
    const activeCategory = searchParams.category
      ? (productCategories.find(
          (category) => category.slug === searchParams.category,
        ) ?? {
          name: product.category?.name ?? "Category",
          slug: searchParams.category,
        })
      : productCategories[0]
    const categorySlug = activeCategory?.slug
    const categoryName = activeCategory?.name ?? "Category"
    const productTypeSlug = product.type
      ? productTypeSlugFromValue(
          product.type as Parameters<typeof productTypeSlugFromValue>[0],
        )
      : undefined
    const pricingSlug = product.pricingModel
      ? pricingModelSlugFromValue(product.pricingModel)
      : undefined

    if (categorySlug) {
      if (!searchParams.category) {
        for (const category of productCategories) {
          if (!category.slug) continue
          links.push({
            label: category.name,
            href: categoryPath(category.slug),
            description: `Browse the ${category.name} category.`,
          })
        }
      }

      if (pricingSlug && !searchParams.pricingModel) {
        links.push({
          label: `${categoryName} with ${pricingSlug.replace(/-/g, " ")} pricing`,
          href: categoryPricingPath(categorySlug, pricingSlug),
          description: "Narrow this category by pricing model.",
        })
      }

      if (productTypeSlug && !searchParams.productType) {
        links.push({
          label: `${categoryName} ${productTypeSlug.replace(/-/g, " ")}`,
          href: categoryProductTypePath(categorySlug, productTypeSlug),
          description: "Narrow this category by product type.",
        })
      }

      for (const platform of product.platforms ?? []) {
        const platformMeta = getPlatformMetaByValue(platform)
        if (!platformMeta || searchParams.platform) continue
        links.push({
          label: `${categoryName} for ${platformMeta.label}`,
          href: categoryPlatformPath(categorySlug, platformMeta.slug),
          description: "Narrow this category by supported platform.",
        })
      }
    }

    if (searchParams.alternative && categorySlug && !searchParams.category) {
      links.push({
        label: "Alternative by category",
        href: alternativeCategoryPath(searchParams.alternative, categorySlug),
        description: "Narrow this alternatives directory by category.",
      })
    }

    if (pricingSlug && !searchParams.category) {
      links.push({
        label: `${pricingSlug.replace(/-/g, " ")} pricing`,
        href: pricingModelPath(pricingSlug),
        description: "Browse this pricing model across Shipyard.",
      })
    }

    if (productTypeSlug && !searchParams.category) {
      links.push({
        label: `${productTypeSlug.replace(/-/g, " ")} products`,
        href: productTypePath(productTypeSlug),
        description: "Browse this product type across Shipyard.",
      })
    }
  }

  return uniqueLinks(links, 8)
}

function buildLinkGroups({
  products,
  searchParams,
}: {
  products: ProductCardBase[]
  searchParams: ProductSlicePageProps["searchParams"]
}): LinkGroup[] {
  return [
    {
      title: "Alternative directories",
      links: buildProductAlternativeLinks(products),
    },
    {
      title: "Tags from these products",
      links: buildProductTagLinks(products),
    },
    {
      title: "Adjacent filters",
      links: buildAdjacentFilterLinks({ products, searchParams }),
    },
  ].filter((group) => group.links.length)
}

export function ProductSlicePage({
  title,
  description,
  pagePath,
  scriptKeyPrefix,
  breadcrumbs,
  relatedLinks,
  products,
  priority,
  total,
  hasMore,
  parsed,
  searchParams,
  itemListName,
  itemListDescription,
  faqQualifier,
}: ProductSlicePageProps) {
  const canonical = directoryPath(pagePath, parsed)
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://shipyardhq.dev"
  ).replace(/\/$/, "")
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${baseUrl}${canonical}#itemlist`,
    name: itemListName,
    description: itemListDescription,
    itemListOrder:
      parsed.sort === "az"
        ? "https://schema.org/ItemListOrderAscending"
        : "https://schema.org/ItemListOrderDescending",
    numberOfItems: total,
    itemListElement: products.slice(0, 20).map((product, index) =>
      buildProductListItem({
        product,
        position: (parsed.page - 1) * PSEO_PRODUCT_SLICE_PAGE_SIZE + index + 1,
        siteUrl: baseUrl,
      }),
    ),
  }
  const collectionPage = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${baseUrl}${canonical}#collection`,
    url: `${baseUrl}${canonical}`,
    name: title,
    description,
    mainEntity: {
      "@id": `${baseUrl}${canonical}#itemlist`,
    },
  }

  const faq = buildDirectoryFaq({
    title,
    count: total,
    qualifier: faqQualifier,
    pageUrl: pagePath,
  })
  const visibleFaq = faq.mainEntity.map((entry) => ({
    question: entry.name,
    answer: entry.acceptedAnswer.text,
  }))
  const linkGroups = buildLinkGroups({ products, searchParams })
  const directoryLinks = buildRelatedLinks({ breadcrumbs, relatedLinks })
  const structuredData = (
    <>
      <CoreStructuredData
        scriptKeyPrefix={scriptKeyPrefix}
        webPage={{ path: canonical, name: title }}
        breadcrumbs={{ items: breadcrumbs }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemList).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionPage).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faq).replace(/</g, "\\u003c"),
        }}
      />
    </>
  )
  const afterFeed = (
    <>
      {directoryLinks.length > 0 && (
        <section>
          <h2>Related directories</h2>
          <ul>
            {directoryLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} title={link.description}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {linkGroups.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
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
      <section>
        <h2>Frequently asked questions</h2>
        {visibleFaq.map((entry) => (
          <Disclosure key={entry.question} summary={entry.question}>
            <p>{entry.answer}</p>
          </Disclosure>
        ))}
      </section>
    </>
  )

  return (
    <TaxonomyListing
      carbonPathname={pagePath}
      title={title}
      description={description}
      icon={<Compass size={25} />}
      products={products}
      priority={priority}
      hasMore={hasMore}
      parsed={parsed}
      scope={searchParams}
      total={total}
      feedTestId="pseo-slice-feed-section"
      afterFeed={afterFeed}
      structuredData={structuredData}
    />
  )
}
