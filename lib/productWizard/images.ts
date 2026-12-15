export const IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/svg+xml",
]
export const IMAGE_SIZE_LIMIT = 5 * 1024 * 1024
export const MAX_SCREENSHOTS = 6

export function imageError(file: File) {
  if (!IMAGE_TYPES.includes(file.type))
    return "Choose a PNG, JPEG, WebP, AVIF, GIF or SVG image."
  if (!file.size) return "This file is empty. Choose a different image."
  if (file.size > IMAGE_SIZE_LIMIT) return "Choose an image up to 5 MB."
}

export async function uploadListingImage(
  file: File,
  productId: string,
  folder: "logos" | "banners" | "media",
) {
  const data = new FormData()
  data.set("file", file)
  data.set("productId", productId)
  data.set("folder", folder)
  const res = await fetch("/api/uploads", {
    method: "POST",
    body: data,
    signal: AbortSignal.timeout(60000),
  })
  if (res.status === 401) throw new Error("Sign in again to upload images.")
  if (res.status === 415)
    throw new Error("Couldn’t read this image. Try a different file.")
  if (!res.ok) throw new Error("Upload failed. Please try again.")
  const { url } = await res.json()
  if (typeof url !== "string" || !url)
    throw new Error("Upload failed. Please try again.")
  return url
}
