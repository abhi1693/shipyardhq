import { describe, expect, it } from "vitest"

import {
  productProfileWebsiteLink,
  productReferralUrl,
} from "@/lib/products/referral-url"
import { productWebsiteRedirectPath } from "@/lib/routes"

describe("product card routes", () => {
  it("preserves sponsored referral attribution, existing parameters and fragments", () => {
    const href = productReferralUrl(
      {
        websiteUrl: "maker.example/start?plan=pro&utm_source=custom#plans",
        metadata: { utmCampaign: "launch" },
      },
      "sponsored-card",
    )
    expect(href).toBe(
      "https://maker.example/start?plan=pro&utm_source=custom&utm_medium=referral&utm_campaign=launch&utm_content=sponsored-card#plans",
    )
  })

  it.each(["", "https://", "https://invalid host"])(
    "handles an unusable destination %s",
    (websiteUrl) => {
      expect(productReferralUrl({ websiteUrl }, "sponsored-card")).toBeNull()
    },
  )

  it.each([
    { isPaid: true, hasBacklink: false, tagged: true, sponsored: true },
    { isPaid: false, hasBacklink: false, tagged: true, sponsored: false },
    { isPaid: true, hasBacklink: true, tagged: false, sponsored: true },
  ])(
    "selects referral parameters independently of sponsorship for %o",
    ({ isPaid, hasBacklink, tagged, sponsored }) => {
      const websiteUrl = "https://maker.example/start"
      const link = productProfileWebsiteLink(
        { websiteUrl, metadata: { utmCampaign: "launch" } },
        { isPaid, hasBacklink },
      )
      expect(link.href).toBe(
        tagged
          ? websiteUrl +
              "?utm_source=shipyard&utm_medium=referral&utm_campaign=launch&utm_content=product-redirect"
          : websiteUrl,
      )
      expect(link.rel.split(" ").includes("sponsored")).toBe(sponsored)
    },
  )

  it("exposes the direct product website redirect path", () => {
    expect(productWebsiteRedirectPath("example-product")).toBe(
      "/r/example-product",
    )
  })
})
