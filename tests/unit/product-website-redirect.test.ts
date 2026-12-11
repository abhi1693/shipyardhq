// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { GET as redirectProduct } from "@/app/(public)/r/[slug]/route"
import { GET as redirectSponsor } from "@/app/(public)/r/sponsored/[slug]/route"

const { findFirst, recordClick } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  recordClick: vi.fn().mockResolvedValue(undefined),
}))
vi.mock("@/lib/prisma", () => ({ default: { product: { findFirst } } }))
vi.mock("@/lib/server/analytics/productWebsiteClicks", () => ({
  recordProductWebsiteClick: recordClick,
}))

describe.each([
  { path: "/r/maker", handler: redirectProduct, content: "product-redirect" },
  {
    path: "/r/sponsored/maker",
    handler: redirectSponsor,
    content: "sponsored-card",
  },
])("existing $path links", ({ path, handler, content }) => {
  const request = new NextRequest(new URL(path, "https://shipyard.example"))
  const params = Promise.resolve({ slug: "maker" })
  beforeEach(() => vi.clearAllMocks())

  it("redirects to the campaign URL and counts the visit once", async () => {
    findFirst.mockResolvedValue({
      id: "123",
      websiteUrl: "https://maker.example/",
      metadata: { utmCampaign: "launch" },
    })
    const response = await handler(request, { params })
    expect(response.status).toBe(307)
    expect(response.headers.get("location")).toBe(
      `https://maker.example/?utm_source=shipyard&utm_medium=referral&utm_campaign=launch&utm_content=${content}`,
    )
    expect(recordClick).toHaveBeenCalledExactlyOnceWith("123")
  })

  it("falls back to the profile without recording a website click", async () => {
    findFirst.mockResolvedValue(null)
    const response = await handler(request, { params })
    expect(response.headers.get("location")).toBe(
      "https://shipyard.example/products/maker",
    )
    expect(recordClick).not.toHaveBeenCalled()
  })
})
