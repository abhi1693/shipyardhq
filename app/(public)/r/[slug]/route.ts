import { NextResponse, type NextRequest } from "next/server"

import prisma from "@/lib/prisma"
import {
  productReferralSelect,
  productProfileWebsiteLink,
} from "@/lib/products/referral-url"
import { productPath } from "@/lib/routes"
import { recordProductWebsiteClick } from "@/lib/server/analytics/productWebsiteClicks"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const product = await prisma.product.findFirst({
    where: { slug, status: "published" },
    select: {
      id: true,
      ...productReferralSelect,
    },
  })

  const destination = product && productProfileWebsiteLink(product).href
  if (product && destination) {
    await recordProductWebsiteClick(product.id).catch((error) => {
      console.error("[analytics] failed to record product website click", {
        productId: product.id,
        error,
      })
    })
  }

  const response = NextResponse.redirect(
    destination ?? new URL(productPath(slug), request.url),
    307,
  )
  response.headers.set("Cache-Control", "no-store")
  response.headers.set("X-Robots-Tag", "noindex, nofollow")
  return response
}
