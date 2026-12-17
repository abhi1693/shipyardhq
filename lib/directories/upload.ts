import { createHash } from "node:crypto"
import { readFile, stat } from "node:fs/promises"
import sharp from "sharp"
import { blobExists, putBlob } from "@/lib/blob"
import {
  coverVariant,
  coverWidths,
  directoryMediaUrl,
  mediaKeyPattern,
} from "./media"

type Kind = keyof typeof mediaKeyPattern
type Upload = { key: string; body: Buffer }
const maxBytes = 10 * 1024 * 1024
const hash = (data: Buffer) => createHash("sha256").update(data).digest("hex")

export class MediaError extends Error {}

// Rebuild the smaller images from the normalized cover. A portable backup
// therefore only needs the original objects referenced by the database.
async function imageSet(key: string, body: Buffer) {
  const files = [{ key, body }]
  if (mediaKeyPattern.cover.test(key)) {
    for (const width of coverWidths)
      files.push({
        key: coverVariant(key, width),
        body: await sharp(body).resize(width).webp({ quality: 82 }).toBuffer(),
      })
  }
  return files
}

export async function restoreDirectoryMedia(key: string, body: Buffer) {
  const logo = mediaKeyPattern.logo.test(key)
  if (
    (!logo && !mediaKeyPattern.cover.test(key)) ||
    body.length > maxBytes ||
    !key.endsWith("/" + hash(body) + ".webp")
  )
    throw new MediaError("Invalid directory media key or checksum.")

  const meta = await sharp(body, { limitInputPixels: 1200 * 630 }).metadata()
  if (
    meta.format !== "webp" ||
    (meta.pages ?? 1) !== 1 ||
    meta.width !== (logo ? 128 : 1200) ||
    meta.height !== (logo ? 128 : 630)
  )
    throw new MediaError("Invalid directory image format or dimensions.")
  return imageSet(key, body)
}

export async function prepareDirectoryMedia(
  kind: Kind,
  file: string,
): Promise<Upload[]> {
  try {
    const info = await stat(file)
    if (!info.isFile() || info.size > maxBytes)
      throw new MediaError("Choose an image file up to 10 MB.")
    const source = await readFile(file)
    const image = sharp(source, {
      limitInputPixels: 25_000_000,
      failOn: "warning",
    })
    const meta = await image.metadata()
    if (
      !meta.format ||
      !["jpeg", "webp", "png", "heif"].includes(meta.format) ||
      (meta.pages ?? 1) > 1
    )
      throw new MediaError("Choose a still PNG, JPEG, AVIF or WebP image.")
    const pipeline = image.autoOrient().toColourspace("srgb")
    const body =
      kind === "logo"
        ? await pipeline
            .resize(128, 128, {
              fit: "contain",
              background: { r: 0, g: 0, b: 0, alpha: 0 },
            })
            .webp({ lossless: true })
            .toBuffer()
        : await pipeline
            .resize(1200, 630, { fit: "cover", position: "centre" })
            .webp({ quality: 88 })
            .toBuffer()
    const key = `directories/${kind}s/${hash(body)}.webp`
    return await imageSet(key, body)
  } catch (error) {
    if (error instanceof MediaError) throw error
    throw new MediaError(
      "Cannot decode this image. Check the file and use a still image of up to 25 megapixels.",
    )
  }
}

export async function readPublicDirectoryImage(key: string) {
  const response = await fetch(directoryMediaUrl(key), {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  })
  if (
    !response.ok ||
    response.headers.get("content-type")?.split(";")[0] !== "image/webp" ||
    Number(response.headers.get("content-length")) > maxBytes
  ) {
    throw new MediaError("R2 public image verification failed for " + key)
  }
  return Buffer.from(await response.arrayBuffer())
}

// Only the operator CLI writes to R2. Verify the exact bytes through the public
// host before switching a database reference. Leave the previous object intact.
export async function storeDirectoryMedia({ key, body }: Upload) {
  if (
    !process.env.R2_BUCKET?.trim() ||
    !process.env.R2_PUBLIC_BASE_URL?.startsWith("https://")
  ) {
    throw new MediaError(
      "Configure R2_BUCKET and the HTTPS R2_PUBLIC_BASE_URL before uploading.",
    )
  }
  try {
    const exists = await blobExists(key)
    if (!exists) await putBlob(key, body, { contentType: "image/webp" })
    if (!(await readPublicDirectoryImage(key)).equals(body)) {
      throw new MediaError(
        "R2 public verification failed. The previous directory image is unchanged.",
      )
    }
    return exists ? "reused" : "uploaded"
  } catch (error) {
    if (error instanceof MediaError) throw error
    throw new MediaError(
      "Directory upload failed. Check R2 credentials, bucket and public image access.",
    )
  }
}
