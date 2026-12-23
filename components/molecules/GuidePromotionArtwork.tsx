import { ArrowRight } from "lucide-react"
import { Image } from "@/components/atoms/image"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import type { Creative } from "@/lib/commerce/creative"
import { ADVERTISE_PATH } from "@/lib/routes"
import { sampleAd } from "./ServiceArtwork"

export const guideExample: Creative = {
  ...sampleAd,
  name: "Your product",
  image: "/images/beacon-preview.webp",
  headline:
    "Reach founders as they research products and plan their next launch.",
  cta: "Explore promoted listings",
}

export function GuidePromotionArtwork({
  ad,
  sample = false,
  rate,
}: {
  ad: Creative
  sample?: boolean
  rate?: string
}) {
  const logo = (
    <ProductLogoImage
      src={ad.logo}
      name={ad.name}
      width={64}
      height={64}
      className="guide-sponsor-logo"
    />
  )
  return (
    <>
      <span
        className="guide-card-image guide-sponsor-cover"
        style={{ backgroundColor: ad.color }}
        aria-hidden="true"
      >
        {ad.image ? (
          <Image
            src={ad.image}
            width={640}
            height={320}
            sizes="(max-width: 575px) 90vw, (max-width: 849px) 45vw, (max-width: 1139px) 30vw, 24vw"
            alt=""
            placeholder="empty"
            className="guide-sponsor-preview"
            fallback={logo}
          />
        ) : (
          logo
        )}
      </span>
      <span className="guide-card-meta">
        <span>{sample ? "Sample ad" : "Sponsored"}</span>
        {rate && <span>{rate}</span>}
      </span>
      <strong className="guide-sponsor-name" title={ad.name}>
        {ad.image && ad.logo && ad.logo !== ad.image && (
          <span className="guide-sponsor-mark" aria-hidden="true">
            {logo}
          </span>
        )}
        {ad.name}
      </strong>
      <span className="guide-sponsor-copy" title={ad.headline}>
        {ad.headline}
      </span>
      <span className="guide-sponsor-action">
        {ad.cta}
        <ArrowRight aria-hidden="true" size={16} />
      </span>
    </>
  )
}

export function GuidePromotionFallback({ loading }: { loading: boolean }) {
  return loading ? (
    <span className="campaign-link" aria-busy="true" aria-hidden="true">
      <span className="guide-card-image" />
      <span className="guide-card-meta">&nbsp;</span>
      <span className="guide-sponsor-name">&nbsp;</span>
      <span className="guide-sponsor-copy">&nbsp;</span>
      <span className="guide-sponsor-action">&nbsp;</span>
    </span>
  ) : (
    <a className="campaign-link" href={ADVERTISE_PATH + "#promoted"}>
      <GuidePromotionArtwork sample ad={guideExample} />
    </a>
  )
}
