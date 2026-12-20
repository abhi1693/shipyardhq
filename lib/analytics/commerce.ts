import { isAd, titles, unitLabel, type Offer } from "@/lib/commerce/catalog"

export type SaleLine = Pick<Offer, "sku" | "units" | "days" | "priceCents"> & {
  quantity: number
}
export function gaItem(line: SaleLine) {
  return {
    item_id: line.sku,
    item_name: titles[line.sku],
    item_brand: "Shipyard HQ",
    item_category: isAd(line.sku) ? "Advertising" : "Founder services",
    item_variant: unitLabel(line),
    price: line.priceCents / 100,
    quantity: line.quantity,
  }
}
export const commerceEvent = "shipyard:commerce"
export const attributionEvent = "shipyard:attribution"
export function trackSale(
  name:
    | "view_item_list"
    | "select_item"
    | "view_item"
    | "add_to_cart"
    | "remove_from_cart"
    | "view_cart"
    | "begin_checkout"
    | "add_payment_info",
  lines: SaleLine[],
  extra: Record<string, string> = {},
) {
  if (!lines.length) return
  const params = {
    currency: "USD",
    value: lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0) / 100,
    items: lines.map((line, index) => ({ ...gaItem(line), index })),
    ...extra,
  }
  window.dispatchEvent(
    new CustomEvent(commerceEvent, { detail: { name, params } }),
  )
}
export type Attribution = { gaClient: string; gaSession: string }
export function attribution() {
  return new Promise<Attribution | undefined>((resolve) => {
    const timer = setTimeout(() => resolve(undefined), 350)
    const requested = window.dispatchEvent(
      new CustomEvent(attributionEvent, {
        cancelable: true,
        detail: (ids: Attribution) => {
          clearTimeout(timer)
          resolve(ids)
        },
      }),
    )
    if (requested) {
      clearTimeout(timer)
      resolve(undefined)
    }
  })
}

export function promotion(name: "view_promotion" | "select_promotion") {
  const params = {
    promotion_id: "advertise_billboard",
    promotion_name: "Premium billboard",
    creative_slot: "advertise_hero",
    items: [
      {
        item_id: "billboard",
        item_name: titles.billboard,
        item_category: "Advertising",
      },
    ],
  }
  window.dispatchEvent(
    new CustomEvent(commerceEvent, { detail: { name, params } }),
  )
}
