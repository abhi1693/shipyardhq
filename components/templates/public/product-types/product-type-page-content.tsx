import { notFound } from "next/navigation"
import { Boxes } from "lucide-react"
import { ProductDirectory } from "@/components/templates/public/common/ProductDirectory"
import { getProductTypeMeta } from "@/lib/product-types/models"
import { productTypePath, BROWSE_PATH } from "@/lib/routes"
import type { PseoSearchParams } from "@/lib/pseo/product-slices"

export async function ProductTypePageContent({
  params,
  searchParams,
}: {
  params: Promise<{ productType: string }>
  searchParams: Promise<PseoSearchParams>
}) {
  const { productType } = await params
  const meta = getProductTypeMeta(productType)
  if (!meta) notFound()
  return (
    <ProductDirectory
      path={productTypePath(meta.slug)}
      title={`${meta.label} products`}
      description={meta.description}
      label={meta.label}
      qualifier={`built as ${meta.label.toLowerCase()} on Shipyard`}
      section="product-type"
      parent={{ name: "Browse", path: BROWSE_PATH }}
      icon={<Boxes size={25} />}
      filters={{ productType: meta.value }}
      scope={{ productType: meta.slug }}
      searchParams={searchParams}
    />
  )
}
