import type { ReactNode } from "react"

import { CarbonAd } from "@/components/molecules/CarbonAd"

export function PublicAdLayout({
  pathname,
  beforeAd,
  children,
}: {
  pathname: string
  beforeAd?: ReactNode
  children: ReactNode
}) {
  return (
    <div
      className="@container/public-ad relative mx-auto max-w-[1240px] [--public-ad-width:clamp(240px,20vw,300px)] min-[75rem]:ml-[max(calc(var(--public-ad-width)_+_36px),calc((100%_-_1240px_+_var(--public-ad-width))_/_2))] min-[75rem]:w-[calc(100%_-_var(--public-ad-width)_-_72px)]"
      data-public-ad-layout
    >
      {beforeAd}
      <aside
        className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 min-[75rem]:absolute min-[75rem]:inset-y-0 min-[75rem]:right-full min-[75rem]:mr-4 min-[75rem]:flex min-[75rem]:w-[var(--public-ad-width)] min-[75rem]:flex-col min-[75rem]:px-0 min-[75rem]:pt-12 min-[75rem]:[@media(min-height:480px)]:justify-end"
        aria-label="Advertisement"
        data-public-ad-slot
      >
        <div className="min-[75rem]:bottom-[var(--public-ad-bottom,1.5rem)] min-[75rem]:[@media(min-height:480px)]:sticky">
          <CarbonAd pathname={pathname} variant="banner" className="mx-auto" />
        </div>
      </aside>
      {children}
    </div>
  )
}
