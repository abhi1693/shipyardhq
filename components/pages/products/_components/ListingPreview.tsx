"use client"

import { Button } from "@/components/atoms/button"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Image } from "@/components/atoms/image"
import { Film, ImagePlus, Pencil, Play } from "lucide-react"
import { ProductDescriptionCard } from "@/components/molecules/ProductDescriptionCard"
import { YouTubeThumbnail } from "@/components/molecules/YouTubeThumbnail"

export function ListingDescription({ description }: { description?: string }) {
  const [expanded, setExpanded] = useState(false)
  const start = useRef<HTMLDivElement>(null)
  const [clipped, setClipped] = useState(false)
  useEffect(() => {
    const preview = start.current?.firstElementChild
    if (!preview || expanded) return
    const measure = () =>
      setClipped(preview.scrollHeight > preview.clientHeight + 1)
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(preview)
    return () => observer.disconnect()
  }, [description, expanded])
  return (
    <div ref={start} className="my-4 scroll-mt-24">
      <ProductDescriptionCard
        className={`wrap-anywhere [&_.prose]:max-w-none! [&_.prose]:text-[#334e48]! [&_.prose>:first-child]:mt-0! [&_.prose>:last-child]:mb-0! ${!expanded ? "line-clamp-3" : ""}`}
        description={description || "Describe what your product does."}
      />
      {(clipped || expanded) && (
        <Button
          variant="ghost"
          size="auto"
          type="button"
          aria-expanded={expanded}
          onClick={() => {
            if (
              expanded &&
              start.current &&
              start.current.getBoundingClientRect().top < 0
            )
              start.current.scrollIntoView({ block: "start" })
            setExpanded(!expanded)
          }}
          className="mt-1.5 text-[13px] font-semibold text-[#245c4c] hover:underline"
        >
          {expanded ? "Show less" : "Read full description"}
        </Button>
      )}
    </div>
  )
}

function MediaTile({
  children,
  label,
  onClick,
  empty,
}: {
  children: ReactNode
  label: string
  onClick: () => void
  empty: boolean
}) {
  return (
    <Button
      variant="ghost"
      size="auto"
      type="button"
      onClick={onClick}
      className="group block min-w-0 whitespace-normal rounded-md text-[#245c4c] focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span
        className={`relative grid aspect-video max-h-64 place-items-center overflow-hidden rounded-md border bg-[#f4f8f5] transition-colors group-hover:border-[#38816b]! ${empty ? "border-dashed border-[#b4cfc1]!" : ""}`}
      >
        {children}
      </span>
      <span className="mt-2 flex items-center justify-center gap-1.5 text-[13px] font-medium group-hover:underline">
        {!empty && <Pencil size={13} aria-hidden />}
        {label}
      </span>
    </Button>
  )
}

export function ListingMedia({
  cover,
  videoUrl,
  edit,
}: {
  cover?: string
  videoUrl?: string
  edit: () => void
}) {
  const [failed, setFailed] = useState<string>()
  const hasImage = cover !== failed && !!cover && /^https?:\/\//i.test(cover)
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4">
      <MediaTile
        label={hasImage ? "Edit images" : "Add images"}
        empty={!hasImage}
        onClick={edit}
      >
        {hasImage ? (
          <Image
            src={cover}
            onError={() => setFailed(cover)}
            alt=""
            unoptimized
            referrerPolicy="no-referrer"
            fill
            className="object-contain"
          />
        ) : (
          <ImagePlus size={24} strokeWidth={1.5} />
        )}
      </MediaTile>
      <MediaTile
        label={videoUrl ? "Edit video" : "Add video"}
        empty={!videoUrl}
        onClick={edit}
      >
        <YouTubeThumbnail
          url={videoUrl}
          fallback={<Film size={24} strokeWidth={1.5} />}
        />
        <span className="absolute hidden size-9 place-items-center rounded-full bg-black/65 text-white shadow-sm [img+&]:grid">
          <Play className="ml-0.5" size={16} fill="currentColor" aria-hidden />
        </span>
      </MediaTile>
    </div>
  )
}
