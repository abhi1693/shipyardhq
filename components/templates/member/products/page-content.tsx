import Link from "next/link"
import { BarChart3, BadgeCheck, Megaphone, Pencil, Trash2 } from "lucide-react"
import {
  FirstListing,
  ListingIdentity,
  ListingStatus,
  NewListing,
} from "./listing"
import { getUserProducts } from "@/actions/member/products/actions"
import { getMemberDrafts } from "@/actions/product-drafts/actions"
import { ProductDraftList } from "@/components/molecules/ProductDraftList"

import {
  memberProductAnalyticsPath,
  memberProductDeletePath,
  memberProductEditPath,
  memberProductPath,
  memberProductUpgradePath,
} from "@/lib/routes"

type MemberProductRow = Awaited<
  ReturnType<typeof getUserProducts>
>["products"][number]

function ProductActions({ product }: { product: MemberProductRow }) {
  const iconLinkClass =
    "inline-flex size-9 items-center justify-center rounded-lg text-[#526964] transition-colors hover:bg-[#e4f0e9] hover:text-[#245c4c] active:scale-95"

  return (
    <div className="flex items-center justify-end gap-2">
      {product.canViewAnalytics ? (
        <Link
          href={memberProductAnalyticsPath(product.slug)}
          className={iconLinkClass}
          aria-label={`View analytics for ${product.name}`}
          title="Analytics"
        >
          <BarChart3 className="size-5" />
        </Link>
      ) : null}
      <Link
        href={memberProductUpgradePath(product.slug)}
        className={iconLinkClass}
        aria-label={`Promote ${product.name}`}
        title="Promote"
      >
        <Megaphone className="size-5" />
      </Link>
      <Link
        href={memberProductEditPath(product.slug)}
        className={iconLinkClass}
        aria-label={`Edit ${product.name}`}
        title="Edit"
      >
        <Pencil className="size-5" />
      </Link>
      {product.canDelete ? (
        <Link
          href={memberProductDeletePath(product.slug)}
          className="inline-flex size-9 items-center justify-center rounded-lg text-[#526964] transition-colors hover:bg-[#ffdad6] hover:text-[#ba1a1a] active:scale-95"
          aria-label={`Delete ${product.name}`}
          title="Delete"
        >
          <Trash2 className="size-5" />
        </Link>
      ) : null}
    </div>
  )
}

export async function MemberProductsPageContent({
  planId,
}: { planId?: string } = {}) {
  const [{ products: productRows, total }, drafts] = await Promise.all([
    getUserProducts({ limit: "1000" }),
    planId ? [] : getMemberDrafts("all"),
  ])

  if (total === 0 && !drafts.length) {
    return (
      <div className="mx-auto max-w-3xl">
        <FirstListing />
      </div>
    )
  }

  if (planId) {
    return (
      <section className="mx-auto max-w-2xl space-y-5">
        <h1 className="text-2xl font-bold">Choose a product to promote</h1>
        <ul className="divide-y rounded-xl border bg-white">
          {productRows.map((product) => (
            <li key={product.id}>
              <Link
                className="block px-5 py-3 font-medium hover:underline"
                href={`${memberProductUpgradePath(product.slug)}?planId=${encodeURIComponent(planId)}`}
              >
                {product.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    )
  }

  return (
    <section>
      <header className="member-heading">
        <div>
          <h1>Your products</h1>
          <p>
            {total} {total === 1 ? "listing" : "listings"} ·{" "}
            {productRows.filter((p) => p.status === "published").length}{" "}
            published
            {drafts.length > 0 &&
              ` · ${drafts.length} ${drafts.length === 1 ? "draft" : "drafts"}`}
          </p>
        </div>
        <NewListing />
      </header>
      <ul className="member-panel empty:hidden">
        {productRows.map((product) => (
          <li className="member-product" key={product.id}>
            <Link
              className="min-w-0 hover:underline"
              href={
                product.hasValidatedPlan
                  ? memberProductPath(product.slug)
                  : memberProductUpgradePath(product.slug)
              }
            >
              <ListingIdentity
                product={product}
                detail={product.category?.name ?? product.slug}
              />
            </Link>
            <div className="text-sm">
              {product.plan?.name ?? "Free"}
              <span className="flex items-center gap-1 text-xs text-[#526964]">
                {product.verification?.isVerified ? (
                  <>
                    <BadgeCheck className="size-3.5" aria-hidden />
                    Verified
                  </>
                ) : (
                  "Unverified"
                )}
              </span>
            </div>
            <div>
              <ListingStatus status={product.status} />
            </div>
            <ProductActions product={product} />
          </li>
        ))}
      </ul>
      <ProductDraftList drafts={drafts} />
    </section>
  )
}
