import { Image } from "./image"
import covers from "@/lib/guides/cover-files.json"

type GuideCoverProps = {
  src: string
  sizes: string
  className?: string
  eager?: boolean
}

export function GuideCover({ src, sizes, className, eager }: GuideCoverProps) {
  const stem = src
    .replace("/guides/", "/guides/responsive/")
    .replace(/\.webp$/, "")
  return (
    <Image
      src={src}
      alt=""
      width={1024}
      height={506}
      className={className}
      eager={eager}
      unoptimized
      placeholder="empty"
      sources={
        covers.includes(src)
          ? [
              {
                type: "image/avif",
                sizes,
                srcSet: `${stem}-480.avif 480w, ${stem}-1024.avif 1024w`,
              },
            ]
          : undefined
      }
    />
  )
}
