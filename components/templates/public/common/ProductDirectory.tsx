import type { ReactNode } from "react"
import { JsonLdScript } from "next-seo"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { TaxonomyListing, type DirectoryScope } from "./TaxonomyListing"
import { directoryPath } from "@/lib/directory-url"
import { HOME_PATH } from "@/lib/routes"
import { buildProductListItem } from "@/lib/seo/product-list"
import { pluralize } from "@/lib/pluralize"
import {
  getProductSlicePayload,
  parsePseoSearchParams,
  PSEO_PRODUCT_SLICE_PAGE_SIZE,
  type ProductSliceFilters,
  type PseoSearchParams,
} from "@/lib/pseo/product-slices"

type ProductDirectoryProps = {
  path: string
  title: string
  label: string
  description: string
  qualifier: string
  section: string
  parent?: { name: string; path: string }
  icon: ReactNode
  filters: ProductSliceFilters
  scope: DirectoryScope
  searchParams: Promise<PseoSearchParams>
}

export async function ProductDirectory({
  path,
  title,
  label,
  description,
  qualifier,
  section,
  parent,
  icon,
  filters,
  scope,
  searchParams,
}: ProductDirectoryProps) {
  const parsed = parsePseoSearchParams(await searchParams)
  const { products, hasMore, total, priority } = await getProductSlicePayload({
    filters,
    parsed,
  })
  const canonical = directoryPath(path, parsed)
  const siteUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://shipyardhq.dev"
  ).replace(/\/$/, "")
  const prefix = `${section}-${path.split("/").at(-1)}`
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    description: `Browse ${total} ${pluralize(total, "product")} ${qualifier}.`,
    itemListOrder:
      parsed.sort === "az"
        ? "https://schema.org/ItemListOrderAscending"
        : "https://schema.org/ItemListOrderDescending",
    itemListElement: products.slice(0, 20).map((product, index) =>
      buildProductListItem({
        product,
        position: (parsed.page - 1) * PSEO_PRODUCT_SLICE_PAGE_SIZE + index + 1,
        siteUrl,
      }),
    ),
  }
  return (
    <TaxonomyListing
      carbonPathname={path}
      title={title}
      description={description}
      icon={icon}
      scope={scope}
      products={products}
      priority={priority}
      total={total}
      hasMore={hasMore}
      parsed={parsed}
      feedTestId={`${section}-feed-section`}
      structuredData={
        <>
          <CoreStructuredData
            scriptKeyPrefix={prefix}
            webPage={{ path: canonical, name: title }}
            breadcrumbs={{
              items: [
                { name: "Home", path: HOME_PATH },
                ...(parent ? [parent] : []),
                { name: label, path: canonical },
              ],
            }}
          />
          <JsonLdScript data={itemList} scriptKey={`${prefix}-itemlist`} />
        </>
      }
    />
  )
}
