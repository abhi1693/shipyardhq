"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Monitor, Smartphone, CalendarDays } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { Label } from "@/components/atoms/label"
import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import { LaunchCalendar } from "@/components/atoms/date-picker"
import { InlineSelect } from "@/components/molecules/InlineSelect"
import { ServiceArtwork } from "@/components/molecules/ServiceArtwork"
import { requestPlacement } from "@/actions/member/commerce"
import { DAY, titles, type AdSku, type Offer } from "@/lib/commerce/catalog"
import {
  type Creative,
  type PromotionProduct,
  type Reservation,
  defaultCreative,
  firstAvailable,
  targetsFor,
} from "@/lib/commerce/creative"
import { formatLaunchDay } from "@/lib/products/launch"
import { toast } from "sonner"

type BookingOffer = Offer & { sku: AdSku; count: number }
type Props = {
  offers: BookingOffer[]
  products: PromotionProduct[]
  dates: string[]
  today: string
  requestId: string
  taken: Reservation[]
  product?: string
  service?: string
}
const selectClass =
  "mt-2 min-h-10 w-full bg-white [&_[data-slot=select-value]]:truncate"

export function CampaignBuilder(props: Props) {
  const { products, offers } = props
  const [id, setId] = useState(
    (products.find((p) => p.slug === props.product) ?? products[0]).id,
  )
  const [sku, setSku] = useState(
    (offers.find((o) => o.sku === props.service) ?? offers[0]).sku,
  )
  const p = products.find((row) => row.id === id) ?? products[0]
  const offer = offers.find((row) => row.sku === sku) ?? offers[0]
  return (
    <section className="member-panel @container">
      <header className="member-panel-heading">
        <h2>Schedule a placement</h2>
        <span className="text-sm text-[#526964]">
          {offer.count} available · {offer.days} days per run
        </span>
      </header>
      <div className="space-y-5 border-t p-4 text-sm sm:p-6">
        <div className="grid gap-4 @min-[600px]:grid-cols-2">
          <div className="min-w-0">
            <Label id="ad-product">Product</Label>
            <InlineSelect
              ariaLabelledBy="ad-product"
              triggerClassName={selectClass}
              value={p.id}
              onValueChange={setId}
              options={products.map((item) => ({
                label: item.name,
                value: item.id,
              }))}
            />
          </div>
          <div className="min-w-0">
            <Label id="ad-sku">Placement</Label>
            <InlineSelect
              ariaLabelledBy="ad-sku"
              triggerClassName={selectClass}
              value={offer.sku}
              onValueChange={(v) => setSku(v as AdSku)}
              options={offers.map((item) => ({
                label: titles[item.sku],
                value: item.sku,
              }))}
            />
          </div>
        </div>
        <Booking {...props} key={p.id + offer.sku} item={p} offer={offer} />
      </div>
    </section>
  )
}

function Booking({
  item,
  offer,
  dates,
  today,
  taken,
  requestId,
}: Props & { item: PromotionProduct; offer: BookingOffer }) {
  const targets = targetsFor(item, offer.sku)
  const [target, setTarget] = useState(targets[0]?.slug ?? "")
  const [creative, edit] = useState(() => defaultCreative(item))
  const [selected, setDate] = useState("")
  const [mobile, setMobile] = useState(false)
  const [message, setMessage] = useState("")
  const [pending, start] = useTransition()
  const router = useRouter()
  const billboard = offer.sku === "billboard"
  const available = dates.filter((date) =>
    firstAvailable(taken, offer.sku, target, date, offer.days, offer.capacity),
  )
  const date = available.includes(selected) ? selected : available[0]
  const end = date ? new Date(Date.parse(date) + (offer.days - 1) * DAY) : null
  const targeted = offer.sku === "keyword" || offer.sku === "category"
  if (targeted && !targets.length)
    return (
      <p>Please add a matching {offer.sku} to this product before booking.</p>
    )
  function send() {
    setMessage("")
    start(async () => {
      try {
        const result = await requestPlacement({
          requestId,
          sku: offer.sku,
          productId: item.id,
          target,
          start: date,
          creative,
        })
        if (result.error) {
          setMessage(result.error)
          return
        }
        toast.success("Placement reserved for review")
        router.refresh()
      } catch {
        setMessage("Please check your campaign history before trying again.")
      }
    })
  }
  return (
    <>
      {targeted && (
        <div>
          <Label id="ad-target">
            {offer.sku === "keyword" ? "Keyword" : "Category"}
          </Label>
          <InlineSelect
            ariaLabelledBy="ad-target"
            triggerClassName={selectClass}
            value={target}
            onValueChange={setTarget}
            options={targets.map((t) => ({ label: t.name, value: t.slug }))}
          />
        </div>
      )}
      <div className="grid gap-6 @min-[790px]:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold">Campaign preview</h3>
            {billboard && (
              <div className="flex gap-1">
                {(
                  [
                    ["Desktop", Monitor],
                    ["Mobile", Smartphone],
                  ] as const
                ).map(([label, Icon], i) => (
                  <Button
                    variant={mobile === !!i ? "outline" : "ghost"}
                    size="sm"
                    key={label}
                    aria-label={label + " preview"}
                    aria-pressed={mobile === !!i}
                    onClick={() => setMobile(!!i)}
                  >
                    <Icon aria-hidden />
                  </Button>
                ))}
              </div>
            )}
          </div>
          <div className={mobile ? "mx-auto max-w-[355px]" : undefined}>
            <ServiceArtwork ad={creative} compact={!billboard} />
          </div>
          {billboard ? (
            <ArtworkFields
              creative={creative}
              images={item.images}
              onChange={edit}
            />
          ) : (
            <p className="text-[#526964]">
              We use your product’s current name, logo, tagline and website.
              Review the listing before submitting.
            </p>
          )}
        </div>
        <div className="min-w-0 space-y-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <CalendarDays size={16} aria-hidden />
            Start date · UTC
          </h3>
          {date && end ? (
            <>
              <LaunchCalendar
                key={target}
                today={today}
                value={date}
                onChange={setDate}
                earliestDay={dates[0]}
                openings={available}
              />
              <p className="rounded-md bg-[#edf5f1] px-4 py-3 font-medium">
                {formatLaunchDay(date)} – {formatLaunchDay(end)}
              </p>
              <p className="text-[13px] leading-5 text-[#526964]">
                Submit for review to hold these dates and use one placement.
                Declined campaigns and cancellations before the start return the
                unit.
              </p>
              {message && (
                <p role="alert" className="text-red-700">
                  {message}
                </p>
              )}
              <Button
                className="member-primary w-full"
                disabled={pending}
                pending={pending}
                onClick={send}
              >
                Submit for review
              </Button>
            </>
          ) : (
            <p>
              All dates are booked for this placement. Your purchase will remain
              available.
            </p>
          )}
        </div>
      </div>
    </>
  )
}

function ArtworkFields({
  creative: c,
  onChange,
  images,
}: {
  creative: Creative
  onChange: (v: Creative) => void
  images: string[]
}) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 @min-[540px]:grid-cols-2">
        <div className="min-w-0">
          <Label id="ad-template">Template</Label>
          <InlineSelect
            ariaLabelledBy="ad-template"
            triggerClassName={selectClass}
            value={c.template}
            onValueChange={(v) =>
              onChange({ ...c, template: v as Creative["template"] })
            }
            options={[
              { value: "showcase", label: "Product showcase" },
              { value: "brand", label: "Brand campaign" },
              { value: "minimal", label: "Minimal statement" },
            ]}
          />
        </div>
        <div className="min-w-0">
          <Label id="ad-artwork">Artwork</Label>
          <InlineSelect
            ariaLabelledBy="ad-artwork"
            triggerClassName={selectClass}
            value={c.image ?? "none"}
            disabled={c.template === "minimal"}
            onValueChange={(v) =>
              onChange({ ...c, image: v === "none" ? null : v })
            }
            options={[
              { value: "none", label: "No artwork" },
              ...images.map((src, i) => ({
                value: src,
                label: "Product image " + (i + 1),
              })),
            ]}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="ad-color">Brand color</Label>
        <div className="mt-2 flex flex-wrap gap-2">
          {["#173c35", "#04293a", "#392d5e", "#8c391a", "#f2dfbd"].map(
            (color) => (
              <Button
                key={color}
                aria-label={"Use " + color}
                aria-pressed={c.color === color}
                size="icon"
                variant="outline"
                className="size-9 aria-pressed:ring-2 aria-pressed:ring-offset-2"
                style={{ background: color }}
                onClick={() => onChange({ ...c, color })}
              />
            ),
          )}
          <Input
            id="ad-color"
            className="w-28"
            maxLength={7}
            value={c.color}
            onChange={(e) => onChange({ ...c, color: e.target.value })}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="ad-headline">Headline</Label>
        <Input
          id="ad-headline"
          className="mt-2"
          value={c.headline}
          maxLength={80}
          onChange={(e) => onChange({ ...c, headline: e.target.value })}
        />
      </div>
      <div>
        <Label htmlFor="ad-description">Supporting copy</Label>
        <Textarea
          id="ad-description"
          className="mt-2"
          rows={2}
          value={c.description}
          maxLength={150}
          onChange={(e) => onChange({ ...c, description: e.target.value })}
        />
      </div>
      <div>
        <Label htmlFor="ad-cta">Button label</Label>
        <Input
          id="ad-cta"
          className="mt-2"
          value={c.cta}
          maxLength={30}
          onChange={(e) => onChange({ ...c, cta: e.target.value })}
        />
      </div>
      <div>
        <Label htmlFor="ad-url">Destination on your website</Label>
        <Input
          id="ad-url"
          className="mt-2"
          value={c.destination}
          maxLength={2048}
          onChange={(e) => onChange({ ...c, destination: e.target.value })}
        />
      </div>
    </div>
  )
}
