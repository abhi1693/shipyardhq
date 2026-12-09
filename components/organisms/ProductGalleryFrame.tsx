import { ResilientImage } from "@/components/atoms/resilient-image"
import {
  PRODUCT_GALLERY_MAIN_IMAGE_SIZES,
  type DirectProductGalleryImage,
} from "@/lib/images/product-gallery"

export interface ProductMediaGalleryItem {
  id: string
  imageUrl: string
  altText?: string | null
}

export function ProductGalleryFrame({
  item,
  productName,
  directInitialImage,
  initial,
}: {
  item: ProductMediaGalleryItem
  productName: string
  directInitialImage?: DirectProductGalleryImage | null
  initial: boolean
}) {
  const direct =
    initial && directInitialImage?.originalSrc === item.imageUrl
      ? directInitialImage
      : null
  return (
    <a
      href={item.imageUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="profile-gallery-frame"
      aria-label={`Open full-size image for ${productName}`}
    >
      <ResilientImage
        key={item.id}
        src={direct?.src ?? item.imageUrl}
        sources={
          direct ? [{ srcSet: direct.srcSet, sizes: direct.sizes }] : undefined
        }
        alt={item.altText || productName}
        fill
        sizes={direct ? undefined : PRODUCT_GALLERY_MAIN_IMAGE_SIZES}
        className={item.id === "banner" ? "object-cover" : "object-contain"}
        eager={initial}
        loading="eager"
        fetchPriority={initial ? "high" : "auto"}
        preload={initial && !direct}
        fallback={
          <span className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
            Preview unavailable
          </span>
        }
      />
    </a>
  )
}
