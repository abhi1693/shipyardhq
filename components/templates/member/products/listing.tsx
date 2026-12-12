import Image from "next/image"
import { Plus } from "lucide-react"
import Link from "next/link"
import { MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import { isOptimizedImageSrc } from "@/lib/images/sources"

export function NewListing() {
  return (
    <Link href={MEMBER_PRODUCTS_ADD_PATH} className="member-primary">
      <Plus className="size-4" aria-hidden />
      Add product
    </Link>
  )
}

export function FirstListing() {
  return (
    <section className="member-panel">
      <div className="relative aspect-[3/1] min-h-36 bg-[#e8f0ec]">
        <Image
          src="/images/shipyard-sailboat.avif"
          fill
          sizes="(min-width: 1280px) 55vw, 90vw"
          alt=""
          className="object-cover object-[center_57%]"
          priority
        />
      </div>
      <div className="p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight">
          List your first product
        </h2>
        <p className="mt-2 mb-5 max-w-lg text-sm leading-6 text-[#516660]">
          Start with your website, a short description and a screenshot. Once
          your listing is live, you can track visits and clicks here.
        </p>
        <NewListing />
      </div>
    </section>
  )
}

export function ListingIdentity({
  product,
  detail,
}: {
  product: { name: string; logo: string }
  detail: string
}) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#dce6df] bg-[#f6f9f7] font-semibold text-[#245c4c]">
        {isOptimizedImageSrc(product.logo) ? (
          <Image
            src={product.logo}
            alt=""
            width={34}
            height={34}
            className="size-8 object-contain"
          />
        ) : (
          product.name.slice(0, 1).toUpperCase()
        )}
      </span>
      <span className="min-w-0">
        <strong className="block truncate text-sm font-semibold">
          {product.name}
        </strong>
        <span className="block truncate text-xs text-[#526964]">{detail}</span>
      </span>
    </span>
  )
}

export function ListingStatus({ status }: { status: string }) {
  return (
    <span className="member-status" data-status={status}>
      {status}
    </span>
  )
}
