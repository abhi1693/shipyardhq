import type { ReactNode } from "react"
import {
  Braces,
  Boxes,
  Code2,
  GalleryHorizontalEnd,
  Globe2,
  Monitor,
  Smartphone,
} from "lucide-react"

import { TaxonomyIndexPage } from "@/components/templates/public/common/TaxonomyIndexPage"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import {
  getProductTypeMeta,
  PRODUCT_TYPE_SLUGS,
  type ProductTypeSlug,
} from "@/lib/product-types/models"
import { getProductSliceTotal } from "@/lib/pseo/product-slices"
import { HOME_PATH, PRODUCT_TYPES_PATH } from "@/lib/routes"
import { buildPageMetadata } from "@/lib/metadata"
import { BRAND_NAME } from "@/lib/brand"

const PAGE_TITLE = "Product Types"

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: `Browse ${BRAND_NAME} launches by product type, including SaaS, APIs, mobile apps, desktop apps, browser extensions, and open-source tools.`,
  canonical: PRODUCT_TYPES_PATH,
})

const productTypeIcons: Record<ProductTypeSlug, ReactNode> = {
  saas: <Globe2 className="h-5 w-5" aria-hidden />,
  "browser-extension": <GalleryHorizontalEnd className="h-5 w-5" aria-hidden />,
  "mobile-app": <Smartphone className="h-5 w-5" aria-hidden />,
  "desktop-app": <Monitor className="h-5 w-5" aria-hidden />,
  api: <Braces className="h-5 w-5" aria-hidden />,
  "open-source": <Code2 className="h-5 w-5" aria-hidden />,
  other: <Boxes className="h-5 w-5" aria-hidden />,
}

export default async function ProductTypesPage() {
  const items = await Promise.all(
    PRODUCT_TYPE_SLUGS.map(async (slug) => {
      const meta = getProductTypeMeta(slug)

      if (!meta) {
        throw new Error(`Missing product type metadata for ${slug}`)
      }

      return {
        slug: meta.slug,
        name: meta.label,
        description: meta.description,
        count: await getProductSliceTotal({ productType: meta.value }),
        icon: productTypeIcons[slug],
      }
    }),
  )

  return (
    <TaxonomyIndexPage
      carbonPathname="/product-types"
      kind="product types"
      description="Explore web apps, APIs, browser extensions, and other product types."
      items={items}
      structuredData={
        <CoreStructuredData
          scriptKeyPrefix="product-types"
          webPage={{ path: PRODUCT_TYPES_PATH, name: PAGE_TITLE }}
          breadcrumbs={{
            items: [
              { name: "Home", path: HOME_PATH },
              { name: PAGE_TITLE, path: PRODUCT_TYPES_PATH },
            ],
          }}
        />
      }
    />
  )
}
