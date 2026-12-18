"use client"

import { Image } from "@/components/atoms/image"
import { useState, type ReactNode } from "react"
import { youtubeVideoId } from "@/lib/productWizard/youtube"

export function YouTubeThumbnail({
  url,
  fallback = null,
}: {
  url?: string | null
  fallback?: ReactNode
}) {
  const id = youtubeVideoId(url)
  const [failedId, setFailedId] = useState<string | null>(null)
  if (!id || id === failedId) return fallback
  return (
    <Image
      key={id}
      src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`}
      width={320}
      height={180}
      alt=""
      unoptimized
      referrerPolicy="no-referrer"
      className="aspect-video w-full rounded object-cover"
      onError={() => setFailedId(id)}
      onLoad={({ currentTarget }) => {
        // YouTube can return a small placeholder for unavailable videos.
        if (currentTarget.naturalWidth < 320) setFailedId(id)
      }}
    />
  )
}
