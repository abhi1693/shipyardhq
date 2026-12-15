import { putBlob } from "@/lib/blob"
import { imageError } from "@/lib/productWizard/images"

const formats = {
  jpeg: ["image/jpeg", "jpg"],
  png: ["image/png", "png"],
  webp: ["image/webp", "webp"],
  gif: ["image/gif", "gif"],
  svg: ["image/svg+xml", "svg"],
  heif: ["image/avif", "avif"],
} as const

/** Verify the bytes as well as the declared MIME type before any public upload. */
export async function prepareListingImage(file: File) {
  if (imageError(file)) return null
  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    const sharp = (await import("sharp")).default
    const image = sharp(buffer, { limitInputPixels: 40_000_000 })
    const { format, width, height, pages, compression } = await image.metadata()
    if (!format || !width || !height || !Object.hasOwn(formats, format))
      return null
    const [contentType, extension] = formats[format as keyof typeof formats]
    if (
      contentType !== file.type ||
      (format === "heif" && compression !== "av1")
    )
      return null
    // Fully decode the first frame. Keep animations intact and rasterize SVGs.
    const webp = await image.autoOrient().webp({ lossless: true }).toBuffer()
    if (format === "svg" || ((pages ?? 1) === 1 && webp.length < buffer.length))
      return { buffer: webp, extension: "webp", contentType: "image/webp" }
    return { buffer, contentType, extension }
  } catch {
    return null
  }
}

type Image = NonNullable<Awaited<ReturnType<typeof prepareListingImage>>>
export function storeListingImage(prefix: string, image: Image) {
  return putBlob(
    `${prefix}/${crypto.randomUUID()}.${image.extension}`,
    image.buffer,
    {
      access: "public",
      contentType: image.contentType,
    },
  )
}
