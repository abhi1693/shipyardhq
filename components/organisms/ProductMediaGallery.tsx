import {
  ProductGalleryFrame,
  type ProductMediaGalleryItem,
} from "./ProductGalleryFrame"
import { ProductMediaGalleryClient } from "./ProductMediaGalleryClient"
import type { DirectProductGalleryImage } from "@/lib/images/product-gallery"

interface ProductMediaGalleryProps {
  bannerImage?: string | null
  directInitialImage?: DirectProductGalleryImage | null
  media: ProductMediaGalleryItem[]
  productName: string
}

function buildMediaItems({
  bannerImage,
  media,
  productName,
}: Pick<ProductMediaGalleryProps, "bannerImage" | "media" | "productName">) {
  const items: ProductMediaGalleryItem[] = []

  if (bannerImage) {
    items.push({
      id: "banner",
      imageUrl: bannerImage,
      altText: `${productName} banner`,
    })
  }

  for (const item of media) {
    items.push({
      ...item,
      id: item.id,
    })
  }

  return items
}

export function ProductMediaGallery({
  bannerImage,
  directInitialImage,
  media,
  productName,
}: ProductMediaGalleryProps) {
  const mediaItems = buildMediaItems({ bannerImage, media, productName })
  const currentItem = mediaItems[0]

  if (!currentItem) return null

  if (mediaItems.length > 1) {
    return (
      <ProductMediaGalleryClient
        directInitialImage={directInitialImage}
        items={mediaItems}
        productName={productName}
      />
    )
  }

  return (
    <section aria-label="Product gallery">
      <ProductGalleryFrame
        item={currentItem}
        productName={productName}
        directInitialImage={directInitialImage}
        initial
      />
    </section>
  )
}
