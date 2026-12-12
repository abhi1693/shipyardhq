import { DeleteDraftButton } from "@/components/molecules/DeleteDraftButton"
import { Suspense } from "react"
import Link from "next/link"
import Image from "next/image"
import { formatDistanceToNow } from "date-fns"
import { BookOpen, ExternalLink, Wrench, Compass } from "lucide-react"
import { getMemberTrafficOverview } from "@/actions/member/overview/actions"
import { getPartnerSpotlightProducts } from "@/actions/public/products/featured"
import { ProductPlacementLink } from "@/components/molecules/ProductPlacementLink"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { isOptimizedImageSrc } from "@/lib/images/sources"
import {
  BROWSE_PATH,
  GUIDES_PATH,
  TOOLS_PATH,
  MEMBER_OVERVIEW_PATH,
  MEMBER_PRODUCTS_PATH,
  memberProductPath,
} from "@/lib/routes"
import {
  isProductDraftStep,
  productDraftStepPath,
  PRODUCT_DRAFT_STEP_META,
} from "@/lib/productWizard/draft"
import { MemberAnalyticsCharts } from "./analytics-charts"
import {
  FirstListing,
  NewListing,
  ListingIdentity,
  ListingStatus,
} from "../products/listing"

type Snapshot = Awaited<ReturnType<typeof getMemberTrafficOverview>>

export async function MemberOverviewPageContent() {
  const snapshot = await getMemberTrafficOverview()
  return (
    <Overview
      snapshot={snapshot}
      placements={
        snapshot.count ? (
          <Suspense fallback={null}>
            <PartnerSpotlightPanel />
            <CarbonAd pathname={MEMBER_OVERVIEW_PATH} variant="banner" />
          </Suspense>
        ) : null
      }
    />
  )
}

export function Overview({
  snapshot,
  placements,
}: {
  snapshot: Snapshot
  placements?: React.ReactNode
}) {
  const { firstName, products, count, traffic, draft } = snapshot
  return (
    <div className="member-overview">
      <header className="member-heading">
        <div>
          <h1>{firstName ? `Welcome back, ${firstName}` : "Your workspace"}</h1>
          {traffic && (
            <p>
              {count} {count === 1 ? "product" : "products"} ·{" "}
              {traffic.points[0]?.label} – {traffic.points.at(-1)?.label}
            </p>
          )}
        </div>
        {traffic && <NewListing />}
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid min-w-0 gap-6">
          {draft && isProductDraftStep(draft.currentStep) && (
            <section className="member-panel member-panel-heading">
              <div>
                <h2>Continue your draft</h2>
                <p className="text-sm text-[#526964]">
                  {PRODUCT_DRAFT_STEP_META[draft.currentStep].label}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  className="member-link"
                  href={productDraftStepPath(
                    "member",
                    draft.id,
                    draft.currentStep,
                  )}
                >
                  Resume setup
                </Link>
                <DeleteDraftButton draftId={draft.id} />
              </div>
            </section>
          )}
          {traffic ? (
            <>
              <MemberAnalyticsCharts traffic={traffic} />
              <section className="member-panel">
                <div className="member-panel-heading">
                  <h2>Recent products</h2>
                  <Link className="member-link" href={MEMBER_PRODUCTS_PATH}>
                    View all
                  </Link>
                </div>
                {products.map((product) => (
                  <Link
                    href={memberProductPath(product.slug)}
                    key={product.id}
                    className="member-listing"
                  >
                    <ListingIdentity
                      product={product}
                      detail={`Updated ${formatDistanceToNow(product.updatedAt, { addSuffix: true })}`}
                    />
                    <ListingStatus status={product.status} />
                  </Link>
                ))}
              </section>
            </>
          ) : (
            <FirstListing />
          )}
        </div>
        <aside className="grid gap-5">
          <section className="member-panel">
            <div className="member-panel-heading">
              <h2>Resources</h2>
            </div>
            {[
              {
                href: GUIDES_PATH,
                title: "Launch guides",
                detail: "Plan your launch",
                icon: BookOpen,
              },
              {
                href: TOOLS_PATH,
                title: "Free tools",
                detail: "Check SEO and prepare images",
                icon: Wrench,
              },
              {
                href: BROWSE_PATH,
                title: "Browse products",
                detail: "Explore other makers’ listings",
                icon: Compass,
              },
            ].map(({ href, title, detail, icon: Icon }) => (
              <Link key={href} href={href} className="member-listing">
                <span className="flex items-center gap-3">
                  <Icon
                    className="size-4 shrink-0 text-[#28624f]"
                    aria-hidden
                  />
                  <span>
                    <strong className="block text-sm font-semibold">
                      {title}
                    </strong>
                    <span className="text-xs text-[#546a65]">{detail}</span>
                  </span>
                </span>
              </Link>
            ))}
          </section>
          {placements}
        </aside>
      </div>
    </div>
  )
}
async function PartnerSpotlightPanel() {
  const products = await getPartnerSpotlightProducts(1).catch(() => [])
  const product = products[0]

  if (!product) return null

  const tagline = product.tagline?.trim()
  const logoSrc = isOptimizedImageSrc(product.logo) ? product.logo : null
  const logoFallback = product.name.slice(0, 1).toUpperCase()

  return (
    <section className="group relative overflow-hidden rounded-xl bg-[#173e36] p-5 text-white">
      <div className="absolute inset-x-0 top-0 h-1 bg-[#acd6b7]" />
      <div className="relative">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1.5 text-sm font-semibold text-[#213145]">
            {logoSrc ? (
              <Image
                src={logoSrc}
                alt={`${product.name} logo`}
                width={40}
                height={40}
                className="h-full w-full object-contain"
              />
            ) : (
              logoFallback
            )}
          </span>
          <span className="rounded bg-white/10 px-2 py-1 text-xs font-medium text-[#acd6b7]">
            Partner Spotlight
          </span>
        </div>
        <h2 className="text-lg font-semibold">{product.name}</h2>
        {tagline ? (
          <p className="mt-2 text-sm leading-6 text-white/75">{tagline}</p>
        ) : null}
        <ProductPlacementLink
          product={product}
          sponsored
          className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-100 transition-all group-hover:gap-2"
        >
          View partner
          <ExternalLink className="h-4 w-4" aria-hidden />
        </ProductPlacementLink>
      </div>
    </section>
  )
}
