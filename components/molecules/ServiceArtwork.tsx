import { Hexagon, Layers, RadioTower } from "lucide-react"
import { Image } from "@/components/atoms/image"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import type { Creative } from "@/lib/commerce/creative"
import "./service-artwork.css"

export const sampleAd: Creative = {
  name: "Beacon",
  headline: "Spot outages before your customers do.",
  description: "Uptime alerts for your sites and APIs.",
  cta: "Try Beacon",
  destination: "https://example.org",
  template: "brand",
  logo: "",
  image: "/images/beacon-billboard.webp",
  color: "#04293a",
}
export const spotlightExamples = [
  { name: "Beacon", headline: "Monitor uptime", Icon: RadioTower },
  { name: "Forma", headline: "Draw diagrams", Icon: Hexagon },
  { name: "Stackly", headline: "Organize docs", Icon: Layers },
]

function darkText(hex: string) {
  const channels = hex
    .slice(1)
    .match(/../g)
    ?.map((x) => parseInt(x, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return (
    channels &&
    channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722 > 0.179
  )
}
export function ServiceArtwork({
  ad,
  sample = false,
  compact = false,
  sampleIcon: SampleIcon = RadioTower,
  compactAction = false,
  disclosure = "Sponsored",
}: {
  ad: Creative
  sample?: boolean
  compact?: boolean
  sampleIcon?: typeof RadioTower
  compactAction?: boolean
  disclosure?: string
}) {
  const name = (
    <span className="promo-identity">
      {sample ? (
        <span className="promo-mark" data-example={ad.name}>
          <SampleIcon size={20} aria-hidden />
        </span>
      ) : (
        <span className="promo-logo">
          <ProductLogoImage
            src={ad.logo}
            name={ad.name}
            width={42}
            height={42}
          />
        </span>
      )}
      <span>{ad.name}</span>
    </span>
  )
  if (compact)
    return (
      <span className="promo-listing">
        {name}
        {compactAction ? (
          <span className="promo-short promo-price">{ad.cta}</span>
        ) : (
          <span className="promo-short">{ad.headline}</span>
        )}
        <span className="promo-tag">{disclosure}</span>
      </span>
    )
  const art = ad.image && ad.template !== "minimal"
  return (
    <span className="promo-frame">
      <span
        className="promo-creative"
        data-look={art ? ad.template : "minimal"}
        data-light={darkText(ad.color) || undefined}
        style={{ backgroundColor: ad.color }}
      >
        {art && (
          <span className="promo-visual" style={{ color: ad.color }}>
            <Image
              unoptimized={sample}
              fill
              sizes="(max-width: 700px) 100vw, 640px"
              src={ad.image!}
              alt=""
              eager={sample}
            />
          </span>
        )}
        <span className="promo-disclosure">{disclosure}</span>
        <span className="promo-copy">
          {name}
          <strong>{ad.headline}</strong>
          {ad.description && (
            <span className="promo-description">{ad.description}</span>
          )}
          <span className="promo-cta">{ad.cta}</span>
        </span>
      </span>
    </span>
  )
}
