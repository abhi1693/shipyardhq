import { notFound } from "next/navigation"
import { robotsForInventoryCount } from "@/lib/seo/indexing"
import { directoryPath, directoryPageNumber } from "@/lib/directory-url"
import type { Metadata } from "next"
import { Suspense } from "react"

import { UseCasePageContent } from "@/components/templates/public/use-cases/detail/page-content"
import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"
import {
  USE_CASE_DETAIL_INITIAL_PAGE_SIZE,
  getPublicUseCaseMeta,
} from "@/actions/public/use-cases/actions"
import { buildMetaDescription, buildPageMetadata } from "@/lib/metadata"
import { pluralize } from "@/lib/pluralize"
import { getUseCaseStaticParams } from "@/lib/useCases/page-cache"
import { usecasePath } from "@/lib/routes"

export const generateStaticParams = getUseCaseStaticParams

export async function generateMetadata(
  props: Parameters<typeof UseCasePageContent>[0],
): Promise<Metadata> {
  const { slug } = await props.params
  const useCase = await getPublicUseCaseMeta(slug)
  if (!useCase) notFound()

  const countLabel = `${useCase.productCount.toLocaleString("en-US")} ${pluralize(
    useCase.productCount,
    "product",
  )}`
  const fallbackDescription = `Explore ${countLabel} built for ${useCase.label}. Discover launch-ready tools, compare makers, and find products for this use case on Shipyard.`
  const description = buildMetaDescription(
    `${useCase.label} use case products on Shipyard: ${countLabel} curated for launch planning, SaaS workflows, maker research, and product discovery.`,
    fallbackDescription,
  )
  const page = directoryPageNumber((await props.searchParams).page)
  if (
    page > 1 &&
    (page - 1) * USE_CASE_DETAIL_INITIAL_PAGE_SIZE >= useCase.productCount
  )
    notFound()
  const canonical = directoryPath(usecasePath(useCase.slug), { page })

  return {
    ...buildPageMetadata({
      title: `${useCase.label} Use Case`,
      section: "Use Cases",
      description,
      canonical,
      openGraph: {
        url: canonical,
        description,
      },
      twitter: {
        description,
      },
    }),
    robots: robotsForInventoryCount(useCase.productCount),
  }
}

export default function UseCasePage(
  props: Parameters<typeof UseCasePageContent>[0],
) {
  return (
    <Suspense fallback={<TaxonomyDetailSkeleton />}>
      <UseCasePageContent {...props} />
    </Suspense>
  )
}
