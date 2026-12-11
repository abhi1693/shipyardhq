import { notFound } from "next/navigation"
import { BadgeDollarSign } from "lucide-react"
import { ProductDirectory } from "@/components/templates/public/common/ProductDirectory"
import { getPricingModelMeta } from "@/lib/pricing/models"
import { pricingModelPath, PRICING_PATH } from "@/lib/routes"
import type { PseoSearchParams } from "@/lib/pseo/product-slices"

export async function PricingModelPageContent({
  params,
  searchParams,
}: {
  params: Promise<{ pricingModel: string }>
  searchParams: Promise<PseoSearchParams>
}) {
  const { pricingModel } = await params
  const meta = getPricingModelMeta(pricingModel)
  if (!meta) notFound()
  return (
    <ProductDirectory
      path={pricingModelPath(meta.slug)}
      title={`${meta.label} pricing products`}
      description={meta.description}
      label={meta.label}
      qualifier={`with ${meta.label.toLowerCase()} pricing on Shipyard`}
      section="pricing-model"
      parent={{ name: "Pricing", path: PRICING_PATH }}
      icon={<BadgeDollarSign size={25} />}
      filters={{ pricingModel: meta.value }}
      scope={{ pricingModel: meta.slug }}
      searchParams={searchParams}
    />
  )
}
