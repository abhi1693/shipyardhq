"use client"

import { Image } from "@/components/atoms/image"

export function ProviderLogo({
  logo,
  label,
}: {
  logo?: string
  label: string
}) {
  const fallback = (
    <span
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-xs font-bold uppercase"
      aria-hidden
    >
      {label.charAt(0)}
    </span>
  )
  if (!logo) return fallback
  return (
    <Image
      unoptimized
      src={logo}
      width={20}
      height={20}
      alt=""
      className="h-5 w-5 shrink-0 object-contain"
      referrerPolicy="no-referrer"
      fallback={fallback}
    />
  )
}
