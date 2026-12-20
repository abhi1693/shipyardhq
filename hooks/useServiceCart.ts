"use client"
import { useSyncExternalStore } from "react"
import {
  readCart,
  type CartItem,
  type Sku,
  type Offer,
  maxQuantity,
} from "@/lib/commerce/catalog"

const storageKey = "shipyard.services.v1"
const event = "shipyard:cart"
let fallback: string | undefined
function snapshot() {
  try {
    return fallback ?? localStorage.getItem(storageKey) ?? ""
  } catch {
    return fallback ?? ""
  }
}
function read(raw: string) {
  try {
    return readCart(JSON.parse(raw))
  } catch {
    return []
  }
}
function subscribe(onChange: () => void) {
  window.addEventListener(event, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(event, onChange)
    window.removeEventListener("storage", onChange)
  }
}
export function saveCart(rows: CartItem[]) {
  const raw = JSON.stringify(rows)
  try {
    localStorage.setItem(storageKey, raw)
    fallback = undefined
  } catch {
    fallback = raw
  }
  window.dispatchEvent(new Event(event))
}
export const openCartEvent = "shipyard:openCart"
export function addService(offer: Offer) {
  const items = read(snapshot())
  const prev = items.find((item) => item.sku === offer.sku)
  if (prev && prev.version !== offer.version)
    return "Review the updated offer in your cart first."
  if (1 + (prev?.quantity ?? 0) > maxQuantity(offer.sku))
    return "Your cart would exceed the maximum quantity for this service."
  if (prev) prev.quantity++
  else items.push({ sku: offer.sku, version: offer.version, quantity: 1 })
  saveCart(items)
  window.dispatchEvent(new Event(openCartEvent))
}
export function useServiceCart() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null)
  const items = read(raw ?? "")
  function change(sku: Sku, quantity: number, version: number) {
    if (
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      quantity > maxQuantity(sku)
    )
      return
    saveCart(
      items.flatMap((item) =>
        item.sku !== sku
          ? [item]
          : quantity
            ? [{ sku, quantity, version }]
            : [],
      ),
    )
  }
  return {
    items,
    change,
    ready: raw !== null,
    count: items.reduce((sum, i) => sum + i.quantity, 0),
  }
}
