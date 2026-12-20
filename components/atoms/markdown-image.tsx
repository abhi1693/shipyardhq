import type { ComponentProps } from "react"
import { Image } from "@/components/atoms/image"

// Markdown supplies no intrinsic dimensions. Reserve the same frame in the
// editor, listing and failure state, and fit the original artwork inside it.
export function MarkdownImage({ src, alt = "", title }: ComponentProps<"img">) {
  if (!src || typeof src !== "string") return alt

  return (
    <span className="relative my-[1em] block aspect-video w-full overflow-hidden rounded-lg bg-[#f4f8f6]">
      <Image
        src={src}
        alt={alt}
        title={title}
        fill
        unoptimized
        className="m-0! object-contain"
        fallback={
          <span
            data-description-fallback=""
            className="grid size-full place-items-center p-4 text-center text-sm wrap-anywhere text-[#48655e]"
          >
            {alt || "Image unavailable"}
          </span>
        }
      />
    </span>
  )
}
