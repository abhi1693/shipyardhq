import { ensureUrlHasSchema } from "@/lib/utils"

export const productReferralSelect = {
  websiteUrl: true,
  metadata: { select: { utmCampaign: true } },
} as const

type ReferralProduct = {
  websiteUrl?: string | null
  metadata?: { utmCampaign?: string | null } | null
}

export type ProductReferralContent = "sponsored-card" | "product-redirect"

function productWebsiteLinks(
  product: ReferralProduct,
  content?: ProductReferralContent,
) {
  const websiteUrl = ensureUrlHasSchema(product.websiteUrl ?? "")
  const url = URL.parse(websiteUrl)
  if (!url) return { websiteUrl: null, href: null }
  if (!content) return { websiteUrl, href: websiteUrl }

  const params = {
    utm_source: "shipyard",
    utm_medium: "referral",
    utm_campaign: product.metadata?.utmCampaign,
    utm_content: content,
  }
  for (const [key, value] of Object.entries(params)) {
    if (value && !url.searchParams.has(key)) url.searchParams.set(key, value)
  }
  return { websiteUrl, href: url.href }
}

export function productReferralUrl(
  product: ReferralProduct,
  content: ProductReferralContent,
) {
  return productWebsiteLinks(product, content).href
}

export function productProfileWebsiteLink(
  product: ReferralProduct,
  { hasBacklink, isPaid }: { hasBacklink: boolean; isPaid: boolean },
) {
  return {
    ...productWebsiteLinks(
      product,
      hasBacklink ? undefined : "product-redirect",
    ),
    rel: isPaid || hasBacklink ? "noopener sponsored" : "noopener noreferrer",
  }
}
