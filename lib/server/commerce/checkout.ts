import "server-only"
import { createHash } from "node:crypto"
import { z } from "zod"
import { getAppBaseUrl } from "@/lib/app-url"
import { dodoClient } from "@/lib/dodo"
import {
  bookingDays,
  readCart,
  type CartItem,
  isAd,
  isSku,
} from "@/lib/commerce/catalog"
import { Prisma, type CommerceOffer } from "@/lib/vendor/prisma/client"
import prisma from "@/lib/prisma"
import { audit, CommerceError, mode, type Tx } from "./ledger"

export const checkoutPurpose = "shipyard_services"
const checkoutHold = 30 * 60 * 1000
export async function checkProviderProduct(
  externalId: string,
  priceCents: number,
) {
  const product = await dodoClient.products.retrieve(externalId)
  const rate = product.price
  if (
    product.product_id !== externalId ||
    product.is_recurring ||
    rate.type !== "one_time_price" ||
    rate.currency !== "USD" ||
    rate.price !== priceCents ||
    rate.pay_what_you_want ||
    rate.discount_bps ||
    rate.discount
  )
    throw new CommerceError(
      "The Dodo one-time price doesn’t match this offer. Please contact support.",
    )
}

// Each purchase buys time, not a particular date. Cap advance sales of shared
// inventory in days, including outstanding grants and recent checkout holds.
// Actual dates are allocated separately under the same catalog row lock.
async function checkStock(
  tx: Tx,
  offer: CommerceOffer,
  quantity: number,
  now: Date,
) {
  if (!isAd(offer.sku) || offer.sku === "category" || offer.sku === "keyword")
    return
  const [{ days }] = await tx.$queryRaw<{ days: number }[]>`
 SELECT coalesce(sum(l.days*(l.units*l.quantity-
   (SELECT count(*) FROM "CommerceUse" u WHERE u."lineId"=l.id AND u."returnedAt" IS NULL
     AND EXISTS(SELECT 1 FROM "AdCampaign" a WHERE a."useId"=u.id AND a."endsAt"<=${now} AND a.status='approved')))),0)::int AS days
 FROM "CommerceLine" l JOIN "CommerceOrder" o ON o.id=l."orderId"
 WHERE l.sku=${offer.sku} AND o."providerMode"=${mode()} AND
 (o.state IN ('paid','held') OR (o.state='pending' AND o."createdAt">=${new Date(now.getTime() - checkoutHold)}))`
  if (days + offer.days * quantity > bookingDays * offer.capacity)
    throw new CommerceError(
      "There isn’t enough advertising inventory for that quantity. Reduce it or try again later.",
    )
}

export function priceLines(items: CartItem[], offers: CommerceOffer[]) {
  return items.map((item) => {
    const offer = offers.find((row) => row.sku === item.sku)
    if (!offer?.enabled || !offer.externalId || offer.version !== item.version)
      throw new CommerceError(
        "An offer changed or is unavailable. Refresh your cart and review the current prices.",
      )
    return {
      sku: item.sku,
      quantity: item.quantity,
      externalId: offer.externalId,
      priceCents: offer.priceCents,
      days: offer.days,
      units: offer.units,
      version: offer.version,
    }
  })
}

export async function beginCheckout(
  user: { id: string; email: string },
  input: unknown,
  attempt: string,
  analytics?: unknown,
) {
  const cart = readCart(input).sort((a, b) => a.sku.localeCompare(b.sku))
  if (!cart.length || !z.uuidv4().safeParse(attempt).success)
    throw new CommerceError("Review your cart before checking out.")
  const ids = z
    .object({
      gaClient: z.string().regex(/^\d{1,20}\.\d{1,20}$/),
      gaSession: z.string().regex(/^[1-9]\d{0,11}$/),
    })
    .safeParse(analytics)
  const attribution =
    mode() === "live_mode" &&
    process.env.NODE_ENV === "production" &&
    process.env.GOOGLE_ANALYTICS_API_SECRET?.trim() &&
    process.env.GOOGLE_ANALYTICS_ID?.trim() &&
    ids.success
      ? ids.data
      : {}
  const keys = cart.map((i) => i.sku)
  const offers = await prisma.commerceOffer.findMany({
    where: { sku: { in: keys } },
  })
  const quoted = priceLines(cart, offers)
  await Promise.all(
    quoted.map((l) => checkProviderProduct(l.externalId, l.priceCents)),
  )
  const order = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<CommerceOffer[]>`
     SELECT * FROM "CommerceOffer" WHERE sku IN (${Prisma.join(keys)}) ORDER BY sku FOR UPDATE`
    const lines = priceLines(cart, locked)
    const now = new Date()
    const existing = await tx.commerceOrder.findUnique({
      where: { userId_attempt: { userId: user.id, attempt } },
      include: { lines: true },
    })
    if (existing) {
      if (
        existing.providerMode !== mode() ||
        existing.state !== "pending" ||
        existing.createdAt.getTime() < now.getTime() - checkoutHold ||
        existing.lines.length !== lines.length ||
        !lines.every((l) =>
          existing.lines.some(
            (row) =>
              row.sku === l.sku &&
              row.version === l.version &&
              row.quantity === l.quantity,
          ),
        )
      )
        throw new CommerceError(
          "This checkout changed or expired. Check My purchases before starting again.",
        )
      return existing
    }
    const totalCents = lines.reduce(
      (sum, l) => sum + l.priceCents * l.quantity,
      0,
    )
    if (totalCents > 2147483647)
      throw new CommerceError("Please split this cart into smaller orders.")
    for (const offer of locked)
      await checkStock(
        tx,
        offer,
        lines.find((l) => l.sku === offer.sku)!.quantity,
        now,
      )
    return tx.commerceOrder.create({
      data: {
        ...attribution,
        userId: user.id,
        attempt,
        providerMode: mode(),
        totalCents,
        lines: { create: lines },
      },
      include: { lines: true },
    })
  })
  const base = getAppBaseUrl()
  const session = await dodoClient.checkoutSessions.create(
    {
      product_cart: quoted.map((line) => ({
        product_id: line.externalId,
        quantity: line.quantity,
      })),
      customer: { email: user.email },
      minimal_address: true,
      subscription_data: null,
      billing_currency: "USD",
      feature_flags: {
        single_page: true,
        allow_discount_code: false,
        allow_currency_selection: false,
        allow_editing_addons: false,
        allow_customer_editing_email: false,
      },
      metadata: {
        purpose: checkoutPurpose,
        orderId: order.id,
        userId: user.id,
      },
      return_url: new URL("/member/purchases/return/" + order.id, base).href,
      cancel_url: new URL("/advertise?cart=open", base).href,
    },
    {
      idempotencyKey: createHash("sha256")
        .update(mode() + ":" + order.id)
        .digest("hex"),
    },
  )
  if (
    !session.session_id ||
    !session.checkout_url ||
    new URL(session.checkout_url).protocol !== "https:"
  )
    throw new CommerceError(
      "Dodo didn’t return a secure checkout link. Please try again.",
    )
  const result = await prisma.commerceOrder.updateMany({
    where: {
      id: order.id,
      state: "pending",
      OR: [{ sessionId: null }, { sessionId: session.session_id }],
    },
    data: { sessionId: session.session_id },
  })
  if (!result.count)
    throw new CommerceError(
      "This order has already changed. Check My purchases.",
    )
  return {
    url: session.checkout_url,
    mode: mode() === "test_mode" ? "test" : "live",
  }
}

export async function saveOffer(actor: string, input: unknown) {
  const parsed = z
    .object({
      sku: z.string(),
      version: z.number().int().positive(),
      priceCents: z.number().int().min(100).max(1000000),
      capacity: z.number().int().min(0).max(100),
      units: z.number().int().min(1).max(100),
      days: z.number().int().min(0).max(28),
      enabled: z.boolean(),
      externalId: z
        .string()
        .trim()
        .max(128)
        .regex(/^[a-zA-Z0-9_-]*$/),
    })
    .safeParse(input)
  if (!parsed.success)
    throw new CommerceError("Check the price, duration and quantity.")
  const { sku, version, externalId, ...data } = parsed.data
  if (!isSku(sku)) throw new CommerceError("Choose an existing service.")
  if (
    isAd(sku)
      ? !data.capacity ||
        !data.days ||
        data.units !== 1 ||
        (sku === "billboard" && data.capacity !== 1) ||
        (sku === "homepage" && data.capacity > 3) ||
        (sku === "category" && data.capacity > 3) ||
        (sku === "keyword" && data.capacity > 2)
      : data.days ||
        data.capacity ||
        (sku !== "directories" && data.units !== 1)
  )
    throw new CommerceError("These terms don’t fit the placement.")
  if (data.enabled) {
    if (!externalId)
      throw new CommerceError("Enter a Dodo product ID before enabling sales.")
    await checkProviderProduct(externalId, data.priceCents)
  }
  await prisma.$transaction(async (tx) => {
    const update = await tx.commerceOffer.updateMany({
      where: { sku, version },
      data: {
        ...data,
        externalId: externalId || null,
        version: { increment: 1 },
      },
    })
    if (!update.count)
      throw new CommerceError("This offer has changed. Please reload.")
    await audit(tx, actor, sku, "offer.updated", {
      ...data,
      externalId,
      version: version + 1,
    })
  })
}
