import "server-only"

import { deleteBlob, isManagedBlobUrl } from "@/lib/blob"

type ListingImages = {
  logo?: string
  bannerImage?: string | null
  galleryMedia?: string[]
}

function paths(images: ListingImages) {
  const urls = [
    images.logo,
    images.bannerImage,
    ...(Array.isArray(images.galleryMedia) ? images.galleryMedia : []),
  ]
  return new Map(
    urls.flatMap((url) => {
      if (typeof url !== "string" || !url || !isManagedBlobUrl(url)) return []
      const path = URL.parse(url)?.pathname
      return path ? [[path, url] as const] : []
    }),
  )
}

/** Only called after committing the listing. A gallery image can also be the cover. */
export async function removeUnusedProductImages(
  clerkId: string,
  productId: string,
  before: ListingImages,
  after: ListingImages,
) {
  const keep = paths(after)
  const prefix = `/${clerkId}/products/${productId}/`
  const removed = Array.from(paths(before)).filter(
    ([path]) => path.startsWith(prefix) && !keep.has(path),
  )
  await Promise.allSettled(removed.map(([, url]) => deleteBlob(url)))
}
