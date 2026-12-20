import { Button } from "@/components/atoms/button"
import { Badge } from "@/components/atoms/badge"
import { DraftWebsiteForm } from "@/components/molecules/DraftWebsiteForm"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { Image } from "@/components/atoms/image"
import { Plus, BadgeCheck } from "lucide-react"
import Link from "next/link"
import { MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import { isOptimizedImageSrc } from "@/lib/images/sources"

export function NewListing() {
  return (
    <Button asChild size="auto" className="rounded-md bg-primary shadow-none">
      <Link href={MEMBER_PRODUCTS_ADD_PATH} className="member-primary">
        <Plus className="size-4" aria-hidden />
        Add product
      </Link>
    </Button>
  )
}

export function FirstListing({
  heading: Heading = "h2",
}: {
  heading?: "h1" | "h2"
}) {
  return (
    <section className="member-panel grid items-stretch xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="relative min-h-44 bg-[#e8f0ec] xl:col-start-2 xl:row-start-1">
        <Image
          src="/images/shipyard-sailboat.avif"
          fill
          sizes="(min-width: 1280px) 38vw, 90vw"
          alt=""
          className="object-cover object-[center_57%]"
          preload
        />
      </div>
      <div className="p-5 sm:p-8">
        <Heading className="text-xl font-semibold tracking-tight">
          List your first product
        </Heading>
        <p className="mt-2 mb-5 max-w-lg text-sm leading-6 text-[#516660]">
          Enter your website to start a private draft. Review the suggested
          details and add your images before you publish.
        </p>
        <DraftWebsiteForm />
      </div>
    </section>
  )
}

export function ListingIdentity({
  product,
  detail,
  verified,
}: {
  product: { name: string; logo: string }
  detail: string
  verified?: boolean
}) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden
        className="listing-logo grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#dce6df] bg-[#f6f9f7] font-semibold text-[#245c4c]"
      >
        {isOptimizedImageSrc(product.logo) ? (
          <ProductLogoImage
            name={product.name}
            aria-hidden
            src={product.logo}
            fallbackClassName="bg-transparent text-primary"
            width={34}
            height={34}
            className="size-8 object-contain"
          />
        ) : (
          product.name.slice(0, 1).toUpperCase()
        )}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <strong className="truncate text-sm font-semibold">
            {product.name}
          </strong>
          {verified && (
            <BadgeCheck
              size={15}
              aria-label="Verified"
              role="img"
              className="shrink-0 text-primary"
            />
          )}
        </span>
        <span className="block truncate text-xs text-[#526964]">{detail}</span>
      </span>
    </span>
  )
}

export function ListingStatus({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className="member-status border-0 shadow-none"
      data-status={status}
    >
      {status}
    </Badge>
  )
}
