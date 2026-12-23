import { availablePromotedOffer } from "@/lib/server/commerce/ledger"
import { getPlacements, reportPlacement } from "@/lib/server/commerce/delivery"

const headers = { "Cache-Control": "private, no-store" }
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const input = Object.fromEntries(params)
  const items = await getPlacements(input)
  // Legacy consumers expect an array. Only discovery surfaces request a sample.
  if (input.sku === "promoted" && input.sample === "1" && !input.target) {
    const offer = items.length
      ? null
      : await availablePromotedOffer().catch(() => null)
    return Response.json({ items, offer }, { headers })
  }
  return Response.json(items, { headers })
}
export async function POST(request: Request) {
  if (
    request.headers.get("content-type") !== "application/json" ||
    request.headers.get("sec-fetch-site") === "cross-site" ||
    /bot|crawler|spider|preview/i.test(request.headers.get("user-agent") ?? "")
  )
    return new Response(null, { status: 403, headers })
  const input = await request.json().catch(() => null)
  return new Response(null, {
    status: (await reportPlacement(input)) ? 204 : 400,
    headers,
  })
}
