import { describe, expect, it } from "vitest"

import { productProfileWebsiteLink } from "@/lib/products/referral-url"

describe("product referral links", () => {
  it("preserves referral attribution, existing parameters and fragments", () => {
    const { href } = productProfileWebsiteLink({
      websiteUrl: "maker.example/start?plan=pro&utm_source=custom#plans",
      metadata: { utmCampaign: "launch" },
    })
    expect(href).toBe(
      "https://maker.example/start?plan=pro&utm_source=custom&utm_medium=referral&utm_campaign=launch&utm_content=product-redirect#plans",
    )
  })

  it.each(["", "https://", "https://invalid host"])(
    "handles an unusable destination %s",
    (websiteUrl) => {
      expect(productProfileWebsiteLink({ websiteUrl }).href).toBeNull()
    },
  )

  it("keeps the referral destination on a normal listing link", () => {
    const websiteUrl = "https://maker.example/start"
    const link = productProfileWebsiteLink({
      websiteUrl,
      metadata: { utmCampaign: "launch" },
    })
    expect(link.websiteUrl).toBe(websiteUrl)
    expect(link.href).toBe(
      websiteUrl +
        "?utm_source=shipyard&utm_medium=referral&utm_campaign=launch&utm_content=product-redirect",
    )
    expect(link.rel).toBe("noopener noreferrer")
  })
})
