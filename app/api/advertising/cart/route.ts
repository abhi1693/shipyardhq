import { randomUUID } from "node:crypto"
import { auth } from "@clerk/nextjs/server"
import { catalog, CommerceError } from "@/lib/server/commerce/ledger"
import { beginCheckout } from "@/lib/server/commerce/checkout"
import { loadActiveUser } from "@/lib/server/userStatus"

const headers = { "Cache-Control": "private, no-store" }
const returnTo = encodeURIComponent("/advertise?cart=open")
const login = "/login?redirect_url=" + returnTo
const onboarding = "/member/onboarding?redirectTo=" + returnTo

async function shopper() {
  const { userId } = await auth()
  if (!userId) return { destination: login }
  const user = await loadActiveUser(userId)
  if (!user?.onboardedAt) return { destination: onboarding }
  return { user }
}

export async function GET() {
  const [offers, customer] = await Promise.all([catalog(), shopper()])
  return Response.json(
    {
      offers,
      attempt: randomUUID(),
      destination: customer.destination,
      email: customer.user?.email,
    },
    { headers },
  )
}

export async function POST(request: Request) {
  // Only accept the cart's same-origin JSON request. Never accept prices,
  // user IDs, email, or payment destinations from the browser.
  if (
    request.headers.get("content-type") !== "application/json" ||
    request.headers.get("x-shipyard-cart") !== "checkout" ||
    (request.headers.has("sec-fetch-site") &&
      request.headers.get("sec-fetch-site") !== "same-origin")
  )
    return Response.json(
      { error: "Please check out from your cart." },
      { status: 403, headers },
    )
  const customer = await shopper()
  if (!customer.user)
    return Response.json(
      { destination: customer.destination },
      { status: 401, headers },
    )
  const body = await request.json().catch(() => null)
  try {
    const session = await beginCheckout(
      customer.user,
      body?.items,
      body?.attempt,
      body?.analytics,
    )
    return Response.json(session, { headers })
  } catch (error) {
    if (error instanceof CommerceError)
      return Response.json({ error: error.message }, { status: 409, headers })
    console.error(
      "[commerce] Checkout failed",
      error instanceof Error ? error.name : "Unknown error",
    )
    return Response.json(
      { error: "Checkout is unavailable. Please try again." },
      { status: 502, headers },
    )
  }
}
