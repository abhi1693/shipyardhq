import type { IMAGE_TOOL_SLUGS } from "./types"

export type ImageToolSlug = (typeof IMAGE_TOOL_SLUGS)[number]
export type ResizeBy = "Width" | "Height" | "Percentage"

export function imageDimensions(
  tool: ImageToolSlug,
  originalWidth: number,
  originalHeight: number,
  size: number,
  resizeBy: ResizeBy,
  cropRatio: number,
) {
  let width = originalWidth
  let height = originalHeight
  if (tool === "landing-image-resizer") {
    const scale =
      resizeBy === "Percentage"
        ? size / 100
        : size / (resizeBy === "Width" ? originalWidth : originalHeight)
    if (!Number.isFinite(scale) || scale <= 0)
      throw new Error("Enter a positive output size.")
    width = Math.max(1, Math.round(originalWidth * scale))
    height = Math.max(1, Math.round(originalHeight * scale))
  } else if (tool === "image-cropper") {
    width = Math.max(
      1,
      Math.round(Math.min(originalWidth, originalHeight * cropRatio)),
    )
    height = Math.max(
      1,
      Math.round(Math.min(originalHeight, originalWidth / cropRatio)),
    )
  } else if (tool === "favicon-png-generator") {
    width = height = size
  } else if (tool === "open-graph-image-maker") {
    width = 1200
    height = 630
  }
  if (
    ![width, height].every(
      (n) => Number.isSafeInteger(n) && n >= 1 && n <= 16384,
    ) ||
    width * height > 24_000_000
  )
    throw new Error(
      "Choose smaller dimensions (up to 24 megapixels and 16,384 pixels per side).",
    )
  return { width, height }
}
