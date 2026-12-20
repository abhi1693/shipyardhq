import { z } from "zod"
import { type AdSku, firstBookingDay, bookingDays, DAY } from "./catalog"
import { launchDay } from "@/lib/products/launch"

export const templates = ["showcase", "brand", "minimal"] as const
export const creativeSchema = z.object({
  name: z.string().min(1).max(150),
  logo: z.string().max(2048),
  headline: z.string().trim().min(3).max(80),
  description: z.string().trim().max(150),
  image: z.string().max(2048).nullable(),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  template: z.enum(templates),
  cta: z.string().trim().min(2).max(30),
  search: z
    .object({
      slug: z.string(),
      tagline: z.string(),
      keywords: z.array(z.string()),
    })
    .optional(),
  destination: z.url({ protocol: /^https$/ }).max(2048),
})
export type Creative = z.infer<typeof creativeSchema>
export type PromotionProduct = {
  id: string
  name: string
  slug: string
  logo: string
  tagline: string
  websiteUrl: string
  images: string[]
  categories: { name: string; slug: string }[]
  keywords: { name: string; slug: string }[]
}
export type Reservation = {
  sku: string
  target: string
  position: number
  start: string
  end: string
}
export function firstAvailable(
  occupied: Reservation[],
  sku: AdSku,
  target: string,
  start: string,
  days: number,
  capacity: number,
) {
  const end = launchDay(new Date(Date.parse(start) + days * DAY))
  const positions = new Set(
    occupied
      .filter(
        (r) =>
          r.sku === sku &&
          r.target === target &&
          r.start < end &&
          r.end > start,
      )
      .map((r) => r.position),
  )
  for (let i = 1; i <= capacity; i++) if (!positions.has(i)) return i
  return null
}
export function bookingDates(now: Date) {
  const first = firstBookingDay(now).getTime()
  return Array.from({ length: bookingDays }, (_, i) =>
    launchDay(new Date(first + i * DAY)),
  )
}
export function defaultCreative(p: PromotionProduct): Creative {
  return {
    name: p.name,
    logo: p.logo,
    headline: (p.tagline || p.name).slice(0, 80),
    description: "",
    cta: "Visit website",
    image: p.images[0] ?? null,
    template: p.images.length ? "showcase" : "brand",
    color: "#173c35",
    destination: p.websiteUrl,
  }
}
export function targetsFor(p: PromotionProduct, sku: AdSku) {
  return sku === "category" ? p.categories : sku === "keyword" ? p.keywords : []
}
