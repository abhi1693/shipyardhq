import { ResilientImage } from "@/components/atoms/resilient-image"

export function ListingImagePreview({
  src,
  alt,
  sizes,
  eager,
}: {
  src: string
  alt: string
  sizes: string
  eager?: boolean
}) {
  return (
    <ResilientImage
      src={src}
      alt={alt}
      sizes={sizes}
      eager={eager}
      fill
      className="object-contain"
      fallback={
        <span
          className="absolute inset-0 grid place-items-center bg-[#f5f8f6] px-2 text-center text-xs text-[#526964]"
          role="img"
          aria-label={
            alt ? `${alt} preview unavailable` : "Preview unavailable"
          }
        >
          Preview unavailable
        </span>
      }
    />
  )
}
