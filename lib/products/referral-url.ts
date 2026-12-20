import { ensureUrlHasSchema } from "@/lib/utils"

export const productReferralSelect = {
  websiteUrl: true,
  metadata: { select: { utmCampaign: true } },
} as const

type ReferralProduct = {
  websiteUrl?: string | null
  metadata?: { utmCampaign?: string | null } | null
}

function productWebsiteLinks(product: ReferralProduct) {
  const websiteUrl = ensureUrlHasSchema(product.websiteUrl ?? "")
  const url = URL.parse(websiteUrl)
  if (!url) return { websiteUrl: null, href: null }

  const params = {
    utm_source: "shipyard",
    utm_medium: "referral",
    utm_campaign: product.metadata?.utmCampaign,
    utm_content: "product-redirect",
  }
  for (const [key, value] of Object.entries(params)) {
    if (value && !url.searchParams.has(key)) url.searchParams.set(key, value)
  }
  return { websiteUrl, href: url.href }
}

export function productProfileWebsiteLink(product: ReferralProduct) {
  return { ...productWebsiteLinks(product), rel: "noopener noreferrer" }
}
