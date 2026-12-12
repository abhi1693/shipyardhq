"use client"

import type { ReactNode } from "react"
import { Check, Compass, Flag, Telescope } from "lucide-react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/atoms/card"
import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import clsx from "clsx"
import { IconAnchor, IconArrowUpRight, IconBolt } from "@tabler/icons-react"
import { PricingFeature } from "@/components/molecules/PricingFeature"
import { MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import {
  formatPricingOfferPrice,
  type PricingOfferItem,
} from "@/lib/pricing/offer"

const PLACEMENT_SUMMARIES: Record<string, string> = {
  "product-page": "Public product page with a website link",
  "analytics.basic": "Page views and website clicks",
  "analytics.advanced": "Device, location, and AI crawler insights",
  homepageLaunch: "Eligible for Launch of the Day",
  heroWeeklySpot: "Weekly sponsor card on the homepage and Guides",
  partnerSpotlight: "Eligible for sitewide Partner Spotlight",
}

export type PricingCardProps = {
  name: string
  description?: string | null
  price: number
  priceSuffix?: string
  discount?: number | null
  isRecommended?: boolean
  offerItems: PricingOfferItem[]
  ctaHref?: string | null
  ctaLabel?: string
  boostForDays?: number | null
  ctaSlot?: ReactNode
  variant?: "default" | "placement"
}

export function PricingCard({
  name,
  description,
  price,
  priceSuffix,
  discount,
  isRecommended,
  offerItems,
  boostForDays,
  ctaHref = MEMBER_PRODUCTS_ADD_PATH,
  ctaLabel = "Choose this plan",
  ctaSlot,
  variant = "default",
}: PricingCardProps) {
  const isFree = price === 0
  const pctRaw = discount ?? 0
  const pct = Math.min(Math.max(pctRaw, 0), 100)
  const hasDiscount = !isFree && pct > 0 && pct < 100
  const discountedCents = hasDiscount
    ? Math.round(price * (1 - pct / 100))
    : price
  const originalPrice = !isFree ? formatPricingOfferPrice(price) : null
  const displayPrice = isFree
    ? "Free"
    : formatPricingOfferPrice(discountedCents)
  const formattedDiscount = hasDiscount
    ? new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 2,
      }).format(pct)
    : null
  const boostDuration =
    !isFree && typeof boostForDays === "number" && boostForDays > 0
      ? Math.round(boostForDays)
      : null
  const boostLabel =
    boostDuration && boostDuration > 0
      ? `Boosts your launch for ${boostDuration} day${
          boostDuration === 1 ? "" : "s"
        }`
      : null
  if (variant === "placement") {
    const isPro = /pro/i.test(name)
    const Icon = isFree ? Flag : isPro ? Telescope : Compass
    const priority = isFree
      ? ["product-page", "priorityPlacement", "analytics.basic"]
      : isPro
        ? ["heroWeeklySpot", "homepageLaunch", "partnerSpotlight"]
        : ["sponsoredProducts", "priorityPlacement", "analytics.advanced"]
    const highlights = [
      ...priority.flatMap((id) => offerItems.filter((item) => item.id === id)),
      ...offerItems.filter((item) => !priority.includes(item.id)),
    ]
      .slice(0, 3)
      .map((item) => {
        if (item.id === "priorityPlacement") {
          return item.placement === "Priority"
            ? "Priority in Browse and matching directories"
            : "Listed in Browse and matching directories"
        }
        return PLACEMENT_SUMMARIES[item.id] ?? item.label
      })

    return (
      <Card className="launch-plan" data-featured={isRecommended || undefined}>
        <div className="flex items-center gap-3">
          <span className="plan-mark">
            <Icon size={20} aria-hidden />
          </span>
          <h3 className="text-xl font-bold tracking-tight">{name}</h3>
        </div>
        <div className="plan-price">
          {hasDiscount && <del>{originalPrice}</del>}
          <strong>{isFree ? "$0" : displayPrice}</strong>
          <span>{isFree ? "per listing" : priceSuffix}</span>
        </div>
        <p className="plan-window">
          {isFree
            ? "A permanent home for your product."
            : boostDuration
              ? `${boostDuration}-day placement for one product.`
              : "Placement for one product."}
        </p>
        {ctaSlot ??
          (ctaHref && (
            <Button
              asChild
              variant={isRecommended ? "default" : "outline"}
              className="plan-action"
            >
              <a href={ctaHref}>{ctaLabel}</a>
            </Button>
          ))}
        <ul className="plan-highlights">
          {highlights.map((label) => (
            <li key={label}>
              <Check aria-hidden size={16} />
              {label}
            </li>
          ))}
        </ul>
      </Card>
    )
  }

  return (
    <Card
      className={clsx(
        "flex h-full min-h-[34rem] flex-col overflow-hidden rounded-2xl border-none bg-white shadow-[0px_22px_55px_-38px_rgba(15,23,42,0.45)] transition-transform duration-200 ease-out",
        isRecommended && "shadow-[0px_28px_70px_-34px_rgba(15,23,42,0.48)]",
      )}
    >
      <CardHeader className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-xl font-semibold leading-tight text-foreground">
              {name}
            </CardTitle>
            {description && (
              <p className="text-sm text-muted-foreground leading-snug">
                {description}
              </p>
            )}
          </div>
          {isRecommended && !isFree ? (
            <Badge className="inline-flex items-center gap-1 rounded-full border-[color:var(--brand-2)/0.3] bg-[color:var(--brand-2)/0.15] text-[color:var(--brand-2-text,#0a5678)]">
              <IconAnchor className="h-3.5 w-3.5" /> Recommended
            </Badge>
          ) : null}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline gap-2 text-[color:var(--brand-1)]">
            {hasDiscount && originalPrice ? (
              <span className="text-sm text-foreground/60 line-through">
                {originalPrice}
              </span>
            ) : null}
            <span className="text-4xl font-bold tracking-tight">
              {displayPrice}
            </span>
            {!isFree && priceSuffix ? (
              <span className="text-sm text-foreground/80">{priceSuffix}</span>
            ) : null}
          </div>
          {hasDiscount && formattedDiscount ? (
            <span className="inline-flex w-fit items-center rounded-full border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
              Save {formattedDiscount}%
            </span>
          ) : null}
          {isFree && (
            <span className="inline-flex w-fit items-center rounded-full bg-[color:var(--brand-1)/0.12] px-2 py-0.5 text-xs font-semibold uppercase tracking-[0.28em] text-[color:var(--brand-1)]">
              Starter
            </span>
          )}
          {boostLabel ? (
            <div className="flex items-center gap-2 rounded-xl bg-[color:var(--brand-1)/0.06] px-3 py-2 text-sm font-medium text-[color:var(--brand-1)]">
              <IconBolt aria-hidden className="h-4 w-4" />
              <span className="leading-tight">{boostLabel}</span>
            </div>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col">
        <div className="flex-1">
          <ul className="space-y-3">
            {offerItems.map((item) => (
              <PricingFeature key={item.id} label={item.label} enabled />
            ))}
          </ul>
        </div>

        <div className="mt-8">
          {ctaSlot ??
            (ctaHref && (
              <Button
                asChild
                className={clsx(
                  "group h-auto min-h-9 w-full justify-center gap-2 whitespace-normal px-4 text-center leading-5 transition has-[>svg]:px-4",
                  isFree
                    ? "border-[color:var(--brand-1)/0.4] bg-[color:var(--brand-1)] text-white shadow-[0px_20px_55px_-32px_rgba(7,58,104,0.65)] hover:border-[color:var(--brand-1)/0.55] hover:bg-[color:var(--brand-1)/0.92] hover:shadow-[0px_26px_70px_-34px_rgba(7,78,134,0.7)] focus-visible:border-[color:var(--brand-2)/0.6] focus-visible:ring-[color:var(--brand-2)/0.35]"
                    : "shadow-[0px_22px_55px_-32px_rgba(7,58,104,0.65)] hover:shadow-[0px_30px_70px_-38px_rgba(7,78,134,0.7)]",
                )}
              >
                <a href={ctaHref}>
                  <span className="min-w-0">{ctaLabel}</span>
                  {!isFree && (
                    <IconArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  )}
                </a>
              </Button>
            ))}
        </div>
      </CardContent>
    </Card>
  )
}
