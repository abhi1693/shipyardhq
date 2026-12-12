import { notFound } from "next/navigation"
import { Globe2 } from "lucide-react"
import { ProductDirectory } from "@/components/templates/public/common/ProductDirectory"
import { getPlatformMeta } from "@/lib/platforms/config"
import { platformPath } from "@/lib/routes"
import type { PseoSearchParams } from "@/lib/pseo/product-slices"

export async function PlatformPageContent({
  params,
  searchParams,
}: {
  params: Promise<{ platform: string }>
  searchParams: Promise<PseoSearchParams>
}) {
  const { platform } = await params
  const meta = getPlatformMeta(platform)
  if (!meta) notFound()
  return (
    <ProductDirectory
      path={platformPath(meta.slug)}
      title={`${meta.label} products`}
      description={meta.description}
      label={meta.label}
      qualifier={`built for ${meta.label}`}
      section="platform"
      icon={<Globe2 size={25} />}
      filters={{ platform: meta.value }}
      scope={{ platform: meta.slug }}
      searchParams={searchParams}
    />
  )
}
