"use client"

import { useFormContext, useWatch } from "react-hook-form"
import { BadgeCheck, Globe } from "lucide-react"
import { ProductPrice } from "@/components/atoms/product-price"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { ListingImagePreview } from "@/components/molecules/ListingImagePreview"
import type { ProductWizardInputEdit } from "@/lib/productWizard/schema"
import { parseKeywords } from "@/lib/productWizard/transform"
import type { ProductWizardCategoryOption } from "@/types/product-wizard"
import { ListingDescription } from "./ListingPreview"

export function EditListingPreview({
  categories,
}: {
  categories: ProductWizardCategoryOption[]
}) {
  const { control } = useFormContext<ProductWizardInputEdit>()
  const fields = useWatch({ control })
  const cover = fields.bannerImage || fields.galleryMedia?.[0]
  const keywords = parseKeywords(fields.keywordsText)
  const selected = fields.categoryIds
    ?.map((id) => categories.find((item) => item.id === id)?.name)
    .filter(Boolean)
  return (
    <aside className="member-panel min-w-0 self-start p-4 text-sm wrap-anywhere sm:p-5 xl:sticky xl:top-36">
      <h2 className="mb-4 text-base font-semibold">Listing preview</h2>
      {cover && (
        <div className="relative mb-4 aspect-video overflow-hidden rounded-md border bg-[#f3f7f5]">
          <ListingImagePreview
            src={cover}
            alt=""
            sizes="(min-width: 1280px) 28vw, 90vw"
          />
        </div>
      )}
      <div className="flex items-center gap-3">
        {fields.logo && (
          <ProductLogoImage
            name={fields.name || "Product"}
            fallbackClassName="size-12 shrink-0 rounded-md border bg-[#f3f7f5] text-primary"
            width={48}
            height={48}
            className="size-12 rounded-md border object-contain p-1"
            src={fields.logo}
          />
        )}
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-lg font-semibold">
            {fields.name || "Product name"}
            {fields.verificationSuccess && (
              <BadgeCheck
                className="shrink-0 text-primary"
                size={16}
                aria-label="Verified"
              />
            )}
          </p>
          <p className="text-[#526964]">{fields.tagline}</p>
        </div>
      </div>
      <ListingDescription description={fields.description} />
      <div className="space-y-2 border-t pt-3 text-[13px]">
        <p className="flex items-center gap-1.5">
          <Globe size={15} aria-hidden />
          {URL.parse(fields.websiteUrl ?? "")?.hostname}
        </p>
        <p className="font-medium">
          {selected?.join(", ")} · <ProductPrice product={fields} />
        </p>
        {!!keywords.length && (
          <ul className="flex flex-wrap gap-1.5 pt-1">
            {keywords.map((keyword) => (
              <li
                key={keyword}
                className="rounded bg-[#edf4ef] px-2 py-1 text-xs"
              >
                {keyword}
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  )
}
