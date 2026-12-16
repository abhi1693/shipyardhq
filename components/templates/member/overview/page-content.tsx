import { Button } from "@/components/atoms/button"
import { Progress } from "@/components/atoms/progress"
import { DeleteDraftButton } from "@/components/molecules/DeleteDraftButton"
import { Suspense } from "react"
import Link from "next/link"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { formatDistanceToNow } from "date-fns"
import {
  BookOpen,
  ExternalLink,
  Wrench,
  Compass,
  ArrowRight,
  FilePenLine,
  CheckCircle2,
  Circle,
} from "lucide-react"
import { getMemberTrafficOverview } from "@/actions/member/overview/actions"
import { getPartnerSpotlightProducts } from "@/actions/public/products/featured"
import { ProductPlacementLink } from "@/components/molecules/ProductPlacementLink"
import { CarbonAd, PlacementSkeleton } from "@/components/molecules/CarbonAd"
import { isOptimizedImageSrc } from "@/lib/images/sources"
import {
  BROWSE_PATH,
  GUIDES_PATH,
  TOOLS_PATH,
  MEMBER_OVERVIEW_PATH,
  MEMBER_PRODUCTS_PATH,
  memberProductPath,
  memberProductAnalyticsPath,
  memberProductUpgradePath,
} from "@/lib/routes"
import { formatLaunchDay } from "@/lib/products/launch"
import { productDraftStepPath } from "@/lib/productWizard/draft"
import {
  panelForField,
  requiredListingFields,
} from "@/lib/productWizard/listing"
import { ListingSnapshot, ListingDiscovery } from "../products/ListingSnapshot"
import { ListingShare } from "@/components/molecules/ListingShare"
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
          <Suspense fallback={<PlacementSkeleton />}>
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
  const single = snapshot.single
  const live = single?.status === "published" ? single : null
  return (
    <div className="member-overview">
      <header className="member-heading">
        <div>
          <h1>{firstName ? `Welcome back, ${firstName}` : "Your workspace"}</h1>
          {count > 1 && <p>{count} products</p>}
        </div>
        {(count > 0 || draft) && <NewListing />}
      </header>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(21rem,28%)]">
        <div className="grid min-w-0 gap-5">
          {draft && <RecentDraft draft={draft} expanded={!count} />}
          {single && <ListingSnapshot product={single} />}
          {snapshot.trafficUnavailable && (
            <p className="member-panel p-5 text-sm" role="status">
              Traffic data is temporarily unavailable.
            </p>
          )}
          {traffic && (
            <MemberAnalyticsCharts
              traffic={traffic}
              publishedAt={live?.publishedAt}
              heading={
                <div className="member-panel-heading pb-0!">
                  <h2>
                    {live ? "Listing traffic" : "Traffic across products"}
                  </h2>
                  {live && (
                    <Link
                      className="member-link inline-flex items-center gap-1.5"
                      href={memberProductAnalyticsPath(live.slug)}
                    >
                      View analytics
                      <ExternalLink size={14} aria-hidden />
                    </Link>
                  )}
                </div>
              }
            />
          )}
          {live && <ListingDiscovery product={live} />}
          {count > 1 && (
            <section className="member-panel">
              <div className="member-panel-heading">
                <h2>Recent products</h2>
                <Link className="member-link" href={MEMBER_PRODUCTS_PATH}>
                  View all
                </Link>
              </div>
              {products.map((product) => (
                <Link
                  href={
                    product.status === "draft" && !product.launches?.length
                      ? memberProductUpgradePath(product.slug)
                      : memberProductPath(product.slug)
                  }
                  key={product.id}
                  className="member-listing"
                >
                  <ListingIdentity
                    product={product}
                    detail={
                      product.launches?.[0]
                        ? (product.status === "draft"
                            ? "Launches "
                            : "Relaunches ") +
                          formatLaunchDay(product.launches[0].launchDate)
                        : `Updated ${formatDistanceToNow(product.updatedAt, { addSuffix: true })}`
                    }
                  />
                  {product.status === "draft" && !product.launches?.length ? (
                    <span className="member-link">Finish publishing</span>
                  ) : (
                    <ListingStatus
                      status={
                        product.status === "draft"
                          ? "scheduled"
                          : product.status
                      }
                    />
                  )}
                </Link>
              ))}
            </section>
          )}
          {!count && !draft && <FirstListing />}
        </div>
        <aside className="grid min-w-0 gap-5">
          {live ? (
            <ListingShare
              key={live.slug}
              name={live.name}
              slug={live.slug}
              tagline={live.tagline}
            />
          ) : (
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
          )}
          {placements}
        </aside>
      </div>
    </div>
  )
}
function RecentDraft({
  draft,
  expanded,
}: {
  draft: NonNullable<Snapshot["draft"]>
  expanded: boolean
}) {
  const path = productDraftStepPath("member", draft.id, "configuration")
  return (
    <section className="member-panel">
      <div className="member-panel-heading">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-accent text-primary">
            <FilePenLine size={18} aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="wrap-anywhere">{draft.title}</h2>
            <p className="text-sm text-[#526964]">
              Draft · {draft.done} of {requiredListingFields.length} complete
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={expanded ? "default" : "link"}
            size="auto"
            asChild
            className={expanded ? "member-primary" : "member-link p-2"}
          >
            <Link
              href={productDraftStepPath("member", draft.id, draft.currentStep)}
            >
              Resume draft <ArrowRight size={15} aria-hidden />
            </Link>
          </Button>
          <DeleteDraftButton draftId={draft.id} title={draft.title} />
        </div>
      </div>
      {expanded && (
        <>
          <div className="space-y-3 border-t px-5 py-4">
            {draft.tagline && (
              <p className="text-sm leading-6 wrap-anywhere text-[#425852]">
                {draft.tagline}
              </p>
            )}
            <Progress
              aria-label="Draft progress"
              value={draft.done}
              max={requiredListingFields.length}
            />
            <h3 className="pt-1 font-semibold">
              {draft.incomplete.length
                ? "Complete your listing"
                : "Ready to review"}
            </h3>
            <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
              {requiredListingFields.map(([field, label]) => {
                const panel = panelForField(field)
                const missing = draft.incomplete.some(([key]) => key === field)
                const href =
                  panel === "category" || panel === "configuration"
                    ? path + "?panel=" + panel
                    : productDraftStepPath("member", draft.id, panel)
                return (
                  <Link
                    key={field}
                    className="flex min-h-10 items-center gap-2 rounded-md px-2 text-sm hover:bg-accent"
                    href={href}
                  >
                    {missing ? (
                      <Circle
                        className="text-[#60766c]"
                        size={17}
                        aria-label="Missing"
                      />
                    ) : (
                      <CheckCircle2
                        className="fill-primary text-white"
                        size={19}
                        aria-label="Complete"
                      />
                    )}
                    {label}
                    <span className="member-link ml-auto">
                      {missing ? "Add" : "Edit"}
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
          <div className="flex justify-between border-t bg-[#f7faf8] px-5 py-3">
            <Link
              className="member-link"
              href={MEMBER_PRODUCTS_PATH + "?status=draft"}
            >
              All drafts
            </Link>
            <Link className="member-link" href={path}>
              Review listing
            </Link>
          </div>
        </>
      )}
    </section>
  )
}

async function PartnerSpotlightPanel() {
  const products = await getPartnerSpotlightProducts(1).catch(() => [])
  const product = products[0]

  if (!product) return null

  const tagline = product.tagline?.trim()
  const logoSrc = isOptimizedImageSrc(product.logo) ? product.logo : null

  return (
    <section className="group relative overflow-hidden rounded-xl bg-[#173e36] p-5 text-white">
      <div className="absolute inset-x-0 top-0 h-1 bg-[#acd6b7]" />
      <div className="relative">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1.5 text-sm font-semibold text-[#213145]">
            <ProductLogoImage
              src={logoSrc}
              name={product.name}
              width={40}
              height={40}
              fallbackClassName="bg-transparent text-primary"
              className="h-full w-full object-contain"
            />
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
