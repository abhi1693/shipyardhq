"use client"

import type { ReactNode } from "react"
import { Check, Zap } from "lucide-react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/atoms/card"
import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import clsx from "clsx"
import { IconAnchor, IconBolt } from "@tabler/icons-react"
import { PricingFeature } from "@/components/molecules/PricingFeature"
import { MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import { formatPricingOfferPrice } from "@/lib/pricing/offer"

export type PricingCardProps = {
  name: string
  description?: string | null
  price: number
  priceSuffix?: string
  discount?: number | null
  isRecommended?: boolean
  features: {
    id: string
    name: string
    displayName?: string | null
    key: string
    description: string
    enabled: boolean
    isExperimental: boolean
  }[]
  featureIntro?: string
  offerItems?: { id: string; label: string }[]
  ctaHref?: string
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
  features,
  featureIntro,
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
  const emphasizedFeaturePattern = /advanced|spotlight|priority/i
  const displayedOfferItems =
    offerItems ??
    features
      .filter((feature) => feature.enabled)
      .map((feature) => ({
        id: feature.id,
        label: feature.displayName || feature.name,
      }))

  if (variant === "placement") {
    if (isFree) {
      return (
        <article className="col-span-full flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#d5e0e4] bg-white px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{name}</h2>
            <p className="mt-1 text-sm text-[#526773]">
              A permanent product page, standard directory listing, and basic
              analytics.
            </p>
          </div>
          {ctaSlot ?? (
            <a
              href={ctaHref}
              className="rounded-lg border border-[#d1dee2] px-4 py-2 text-sm font-semibold"
            >
              {ctaLabel}
            </a>
          )}
        </article>
      )
    }
    const hasShowcase = features.some(
      (f) => f.enabled && f.key === "homepageLaunch",
    )
    const hasSponsoredRow = features.some(
      (f) => f.enabled && f.key === "sponsoredProducts",
    )
    const isPro = /pro/i.test(name)
    const accentClassName = isRecommended
      ? "text-[#3d674b]"
      : isPro
        ? "text-black"
        : "text-[#375d6b]"
    const checkClassName = isRecommended
      ? "text-[#3d674b]"
      : isPro
        ? "text-black"
        : "text-[#375d6b]"

    return (
      <Card
        className={clsx(
          "relative flex h-full min-h-0 flex-col rounded-xl border bg-white p-0 shadow-none",
          isRecommended ? "border-[#abcab4] bg-[#f6faf6]" : "border-[#E2E8F0]",
        )}
      >
        {isRecommended && !isFree ? (
          <div className="absolute -top-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#16a34a] px-4 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white shadow-lg">
            <IconAnchor className="size-3.5" aria-hidden />
            Recommended
          </div>
        ) : null}

        <CardHeader className="space-y-4 px-6 pt-6 pb-0">
          <div>
            <CardTitle className="text-lg font-semibold leading-6 text-black">
              {name}
            </CardTitle>
            {description ? (
              <p className="mt-1 text-[11px] font-medium leading-[14px] text-[#43474c]">
                {description}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline gap-1">
              {hasDiscount && originalPrice ? (
                <span className="text-sm text-[#74777d] line-through">
                  {originalPrice}
                </span>
              ) : null}
              <span
                className={clsx(
                  "text-[32px] font-bold leading-10",
                  accentClassName,
                )}
              >
                {displayPrice}
              </span>
              {!isFree && priceSuffix ? (
                <span className="text-[11px] font-medium leading-[14px] text-[#43474c]">
                  {priceSuffix}
                </span>
              ) : null}
            </div>
            {hasDiscount && formattedDiscount ? (
              <span className="inline-flex w-fit items-center rounded-full border border-[#16a34a]/25 bg-[#16a34a]/10 px-2 py-0.5 text-xs font-semibold text-[#3d674b]">
                Save {formattedDiscount}%
              </span>
            ) : null}
            {boostLabel ? (
              <div
                className={clsx(
                  "flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.08em]",
                  accentClassName,
                )}
              >
                <Zap className="size-4" aria-hidden />
                <span>{boostLabel}</span>
              </div>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col px-6 pb-6 pt-4">
          {(hasShowcase || hasSponsoredRow) && (
            <div
              className={clsx(
                "mb-4 rounded-lg border px-4 py-3",
                hasShowcase
                  ? "border-[#d3e1d9] bg-[#eff5f0]"
                  : "border-[#e1d1e5] bg-linear-to-r from-[#fbf8fc] to-[#f0e3f4]",
              )}
            >
              <p className="text-xs font-semibold text-[#526773]">
                {hasShowcase
                  ? "Eligible showcase preview"
                  : "Homepage feed preview"}
              </p>
              <div className="mt-2 flex items-center gap-3">
                <IconAnchor
                  aria-hidden
                  className="size-9 rounded-lg bg-white p-2 text-[#425767]"
                />
                <span className="flex-1 text-base font-semibold">
                  Your product
                </span>
                <span className="text-xs font-medium">
                  {hasShowcase ? "Showcase" : "Sponsored"}
                </span>
              </div>
            </div>
          )}
          <div className="border-t border-[#E2E8F0] pt-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#74777d]">
              Where you appear & what you get
            </p>
            {featureIntro ? (
              <p className="mt-2 text-sm font-semibold leading-5 text-black">
                {featureIntro}
              </p>
            ) : null}
          </div>
          <ul className="flex-1 space-y-2 border-t border-[#E2E8F0] pt-6">
            {displayedOfferItems.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 text-sm leading-5 text-[#0b1c30]"
              >
                <Check
                  className={clsx("mt-0.5 size-4 shrink-0", checkClassName)}
                  aria-hidden
                />
                <span
                  className={clsx(
                    emphasizedFeaturePattern.test(item.label)
                      ? "font-semibold"
                      : "font-medium",
                  )}
                >
                  {item.label}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-8">
            {ctaSlot ?? (
              <Button
                asChild
                className={clsx(
                  "h-auto min-h-12 w-full gap-2 whitespace-normal rounded-lg px-4 py-3 text-center text-sm font-semibold leading-5 shadow-none has-[>svg]:px-4 active:scale-[0.98]",
                  isRecommended
                    ? "border-0 bg-black text-white hover:bg-black/90"
                    : isPro
                      ? "border border-black bg-white text-black hover:bg-black hover:text-white"
                      : "border-0 bg-[#346cef] text-white hover:bg-[#0051d5]",
                )}
              >
                <a href={ctaHref}>
                  <span className="min-w-0">{ctaLabel}</span>
                </a>
              </Button>
            )}
          </div>
        </CardContent>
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
          {featureIntro ? (
            <p className="mb-3 text-sm font-semibold text-foreground">
              {featureIntro}
            </p>
          ) : null}
          <ul className="space-y-3">
            {offerItems
              ? offerItems.map((item) => (
                  <PricingFeature
                    key={item.id}
                    label={item.label}
                    enabled={true}
                    isExperimental={false}
                  />
                ))
              : features
                  .filter((f) => f.enabled)
                  .map((f) => (
                    <PricingFeature
                      key={f.id}
                      label={f.displayName || f.name}
                      enabled={true}
                      isExperimental={f.isExperimental}
                      description={f.description}
                    />
                  ))}
          </ul>
        </div>

        <div className="mt-8">
          {ctaSlot ?? (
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
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
