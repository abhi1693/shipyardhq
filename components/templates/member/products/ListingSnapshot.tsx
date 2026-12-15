import Link from "next/link"
import { Button } from "@/components/atoms/button"
import {
  ArrowUpRight,
  BadgeCheck,
  ImagePlus,
  Pencil,
  ShieldCheck,
} from "lucide-react"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { ListingImagePreview } from "@/components/molecules/ListingImagePreview"
import {
  categoryPath,
  memberProductEditPath,
  memberProductPath,
  memberProductUpgradePath,
  productPath,
  tagPath,
} from "@/lib/routes"
import { keywordToSlug } from "@/lib/tags"
import { ListingStatus } from "./listing"

type Listing = {
  name: string
  slug: string
  websiteUrl: string
  status: string
  launches: { launchDate: Date }[]
  publishedAt: Date | null
  logo: string
  tagline: string
  bannerImage: string | null
  ProductMedia: { imageUrl: string }[]
  verification: { isVerified: boolean } | null
  category: { name: string; slug: string }
}

const formatDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

export function ListingSnapshot({ product }: { product: Listing }) {
  const cover = product.bannerImage || product.ProductMedia[0]?.imageUrl
  const launchDate = product.launches?.[0]?.launchDate
  const published = product.status === "published"
  const edit = memberProductEditPath(product.slug)
  const href =
    product.status === "draft" && !launchDate
      ? memberProductUpgradePath(product.slug)
      : memberProductPath(product.slug)
  return (
    <section className="member-panel @container">
      <div className="grid items-center gap-5 p-4 sm:p-6 @min-[670px]:grid-cols-[minmax(0,0.88fr)_minmax(0,1fr)] @min-[800px]:gap-7">
        {cover ? (
          <Link
            aria-label={`Manage ${product.name}`}
            href={href}
            className="relative block aspect-video overflow-hidden rounded-lg border bg-[#f3f7f5]"
          >
            <ListingImagePreview
              eager
              src={cover}
              alt=""
              sizes="(min-width: 1200px) 33vw, (min-width: 768px) 45vw, 94vw"
            />
          </Link>
        ) : (
          <Link
            className="grid min-h-32 place-content-center justify-items-center gap-2 rounded-lg border border-dashed bg-[#f5f9f7] text-sm font-medium text-primary hover:bg-accent @min-[670px]:aspect-video"
            href={edit + "/assets"}
          >
            <ImagePlus size={25} aria-hidden />
            Add a screenshot or banner
          </Link>
        )}
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#526964]">
            <ListingStatus
              status={launchDate && !published ? "scheduled" : product.status}
            />
            {launchDate && (
              <span>
                {published ? "Relaunch · " : ""}
                {formatDate.format(launchDate)}
              </span>
            )}
            {published && !launchDate && product.publishedAt && (
              <span>{formatDate.format(product.publishedAt)}</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {product.logo && (
              <span className="grid size-12 shrink-0 place-items-center rounded-lg border bg-white">
                <ProductLogoImage
                  name={product.name}
                  fallbackClassName="bg-transparent text-primary"
                  src={product.logo}
                  width={40}
                  height={40}
                  className="size-10 object-contain"
                />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="text-xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-2xl">
                <Link href={href} className="hover:underline">
                  {product.name}
                </Link>
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#526964]">
                <span className="wrap-anywhere">
                  {URL.parse(product.websiteUrl)?.hostname}
                </span>
                {product.verification?.isVerified ? (
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    <BadgeCheck size={14} aria-hidden />
                    Verified
                  </span>
                ) : (
                  <Link
                    href={edit + "/validation"}
                    className="member-link inline-flex items-center gap-1"
                  >
                    <ShieldCheck aria-hidden size={14} />
                    Verify domain
                  </Link>
                )}
              </div>
            </div>
          </div>
          <p className="text-sm leading-6 wrap-anywhere text-[#425852]">
            {product.tagline}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="auto" className="member-primary">
              <Link href={href}>
                {launchDate
                  ? "Manage launch"
                  : product.status === "draft"
                    ? "Finish publishing"
                    : "Manage product"}
              </Link>
            </Button>
            <Button asChild variant="outline" className="min-h-10">
              <Link href={edit}>
                <Pencil aria-hidden />
                Edit listing
              </Link>
            </Button>
            {published && (
              <Link
                href={productPath(product.slug)}
                target="_blank"
                rel="noopener noreferrer"
                className="member-link inline-flex min-h-10 items-center gap-1 px-1"
              >
                View listing
                <ArrowUpRight size={15} aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export function ListingDiscovery({
  product,
}: {
  product: Listing & { keywords: string[] }
}) {
  const edit = memberProductEditPath(product.slug)
  return (
    <section className="member-panel">
      <div className="member-panel-heading">
        <h2>Category and keywords</h2>
        <Link href={edit + "#categories"} className="member-link">
          Edit
        </Link>
      </div>
      <div className="space-y-4 px-5 pb-5">
        <Link
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          href={categoryPath(product.category.slug)}
        >
          {product.category.name} <ArrowUpRight size={15} aria-hidden />
        </Link>
        {product.keywords.length ? (
          <ul className="flex flex-wrap gap-2">
            {product.keywords.map((word) => (
              <li key={word} className="min-w-0">
                <Link
                  className="block rounded-md bg-[#edf4f0] px-3 py-1.5 text-[13px] wrap-anywhere text-[#245c4c] hover:underline"
                  href={tagPath(keywordToSlug(word))}
                >
                  {word}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[#526964]">
            Add the words people would use to search for {product.name}.{" "}
            <Link href={edit + "#keywords"} className="member-link">
              Add keywords
            </Link>
          </p>
        )}
      </div>
    </section>
  )
}
