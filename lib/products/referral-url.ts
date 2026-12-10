import { addUtmParams } from "@/lib/marketing/utm"
import { ensureUrlHasSchema } from "@/lib/utils"

export const productReferralSelect = {
  websiteUrl: true,
  metadata: { select: { utmCampaign: true } },
} as const

type ReferralProduct = {
  websiteUrl?: string | null
  metadata?: { utmCampaign?: string | null } | null
}

export function productProfileWebsiteLink(
  product: ReferralProduct,
  { hasBacklink, isPaid }: { hasBacklink: boolean; isPaid: boolean },
) {
  const url = ensureUrlHasSchema(product.websiteUrl ?? "")
  const websiteUrl = URL.canParse(url) ? url : null
  return {
    websiteUrl,
    href: hasBacklink
      ? websiteUrl
      : productReferralUrl(product, "product-redirect"),
    rel: isPaid || hasBacklink ? "noopener sponsored" : "noopener noreferrer",
  }
}

export function productReferralUrl(
  product: ReferralProduct,
  content: "sponsored-card" | "product-redirect",
) {
  if (!product.websiteUrl?.trim()) return null
  const url = URL.parse(ensureUrlHasSchema(product.websiteUrl))
  if (!url || !["https:", "http:"].includes(url.protocol)) return null

  return addUtmParams(url.href, {
    source: "shipyard",
    medium: "referral",
    campaign: product.metadata?.utmCampaign ?? undefined,
    content,
  })
}
