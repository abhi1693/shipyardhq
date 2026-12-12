"use client"

import { Button } from "@/components/atoms/button"
import { useState } from "react"

import { ResilientImage } from "@/components/atoms/resilient-image"
import {
  ProductGalleryFrame,
  type ProductMediaGalleryItem,
} from "./ProductGalleryFrame"
import type { DirectProductGalleryImage } from "@/lib/images/product-gallery"

interface ProductMediaGalleryClientProps {
  directInitialImage?: DirectProductGalleryImage | null
  items: ProductMediaGalleryItem[]
  productName: string
}

export function ProductMediaGalleryClient({
  directInitialImage,
  items: mediaItems,
  productName,
}: ProductMediaGalleryClientProps) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const mediaCount = mediaItems.length
  const currentIndex =
    mediaCount === 0 ? 0 : selectedIndex >= mediaCount ? 0 : selectedIndex

  if (!mediaItems.length) {
    return null
  }

  const currentItem = mediaItems[currentIndex]
  return (
    <section aria-label="Product gallery">
      <ProductGalleryFrame
        item={currentItem}
        productName={productName}
        directInitialImage={directInitialImage}
        initial={currentIndex === 0}
      />
      <div className="profile-gallery-bar">
        <span aria-live="polite">
          {currentItem.altText &&
          currentItem.altText !== productName &&
          currentItem.id !== "banner"
            ? currentItem.altText
            : `Image ${currentIndex + 1} of ${mediaCount}`}
        </span>
        <div className="profile-thumbnails">
          {mediaItems.map((item, index) => (
            <GalleryThumbnailButton
              key={item.id}
              item={item}
              index={index}
              isSelected={index === currentIndex}
              productName={productName}
              onSelect={() => setSelectedIndex(index)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

function GalleryThumbnailButton({
  item,
  index,
  isSelected,
  productName,
  onSelect,
}: {
  item: ProductMediaGalleryItem
  index: number
  isSelected: boolean
  productName: string
  onSelect: () => void
}) {
  return (
    <Button
      variant="ghost"
      size={null}
      type="button"
      onClick={onSelect}
      className="profile-thumbnail"
      aria-pressed={isSelected}
      aria-label={`View image ${index + 1}`}
    >
      <ResilientImage
        src={item.imageUrl}
        alt={item.altText || productName}
        fill
        sizes="48px"
        className="object-cover"
        loading="lazy"
        fetchPriority="low"
        placeholder="empty"
        fallback={
          <span className="flex h-full w-full items-center justify-center bg-[#eef2f7] px-2 text-[10px] font-semibold uppercase tracking-wide text-[#64748b]">
            No preview
          </span>
        }
      />
    </Button>
  )
}
