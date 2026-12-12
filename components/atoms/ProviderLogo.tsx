"use client"

import Image from "next/image"
import { useState } from "react"

export function ProviderLogo({
  logo,
  label,
}: {
  logo?: string
  label: string
}) {
  const [failed, setFailed] = useState<string>()
  if (!logo || failed === logo) {
    return (
      <span
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-xs font-bold uppercase"
        aria-hidden
      >
        {label.charAt(0)}
      </span>
    )
  }
  return (
    <Image
      unoptimized
      src={logo}
      width={20}
      height={20}
      alt=""
      className="h-5 w-5 shrink-0 object-contain"
      referrerPolicy="no-referrer"
      onError={() => setFailed(logo)}
    />
  )
}
