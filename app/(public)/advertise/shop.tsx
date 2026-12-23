"use client"

import { promotion, trackSale } from "@/lib/analytics/commerce"
import { useRef, useEffect, useState, type ReactNode } from "react"
import {
  Search,
  Anchor,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Cuboid,
  Layers,
  Monitor,
  Eye,
  RadioTower,
  Smartphone,
  ShoppingCart,
  Sparkles,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/atoms/button"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/atoms/dialog"
import {
  ServiceArtwork,
  sampleAd,
  spotlightExamples,
} from "@/components/molecules/ServiceArtwork"
import {
  addService,
  openCartEvent,
  useServiceCart,
} from "@/hooks/useServiceCart"
import {
  isAd,
  isSku,
  titles,
  type Sku,
  type Offer,
  type AdSku,
  unitLabel,
  usd,
} from "@/lib/commerce/catalog"

const details = {
  search: {
    tag: "One sponsored result",
    pitch: "Lead a relevant search with your pitch and a link to your listing.",
    features: [
      "Only for searches you already match",
      "One sponsored result per search",
    ],
  },
  billboard: {
    tag: "Exclusive to one advertiser",
    pitch:
      "Run a full-width ad after up to four weekly launches with a direct link to your site.",
    features: [
      "One advertiser at a time on the homepage",
      "Your artwork, headline and button text",
    ],
  },
  promoted: {
    tag: "Across Shipyard",
    pitch: "Reach people browsing new tools on product pages and in guides.",
    features: [
      "A card with your logo and headline",
      "Rotates with other advertisers",
    ],
  },
  homepage: {
    tag: "Alongside new launches",
    pitch:
      "Keep your product in the homepage sponsor row as new launches come and go.",
    features: [
      "A dedicated spot for your entire run",
      "Up to two other sponsors in the row",
    ],
  },
  category: {
    tag: "For people comparing tools",
    pitch:
      "Reach people exploring a category like developer tools or design software.",
    features: [
      "Choose a category on your product listing",
      "Show up beside similar products",
    ],
  },
  keyword: {
    tag: "For a specific use case",
    pitch: "Reach visitors browsing a specific tag, such as uptime monitoring.",
    features: [
      "Use a keyword from your listing",
      "At most one other sponsor on the page",
    ],
  },
} satisfies Record<AdSku, { tag: string; pitch: string; features: string[] }>

export function ExplorePlacements() {
  const ref = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (!ref.current || !window.IntersectionObserver) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        promotion("view_promotion")
        observer.disconnect()
      }
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return (
    <Button className="ad-action" asChild>
      <a
        ref={ref}
        href="#placements"
        onClick={() => promotion("select_promotion")}
      >
        Explore placements <ArrowDown aria-hidden />
      </a>
    </Button>
  )
}

export function AddToCart({ offer }: { offer: Offer }) {
  const [message, setMessage] = useState("")
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ref.current || !window.IntersectionObserver) return
    const watcher = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        trackSale("view_item", [{ ...offer, quantity: 1 }])
        watcher.disconnect()
      }
    })
    watcher.observe(ref.current)
    return () => watcher.disconnect()
  }, [offer])
  return (
    <div key={offer.sku} ref={ref} className="ad-buy">
      <div>
        <div className="ad-price">
          <strong>{usd(offer.priceCents)}</strong>{" "}
          <span>/ {unitLabel(offer)}</span>
        </div>
        {!offer.enabled && <small>Preview price</small>}
      </div>
      <Button
        className="ad-action"
        type="button"
        aria-label={"Add " + titles[offer.sku] + " to cart"}
        onClick={() => {
          const error = addService(offer)
          if (!error) trackSale("add_to_cart", [{ ...offer, quantity: 1 }])
          setMessage(error ?? "")
        }}
      >
        <ShoppingCart aria-hidden />
        Add to cart
      </Button>
      {message && <p role="alert">{message}</p>}
    </div>
  )
}

export function CampaignCallToAction() {
  const { count } = useServiceCart()
  return (
    <section className="ad-closing">
      <div className="ad-contours" aria-hidden />
      <div className="ad-width ad-section">
        <div>
          <h2>
            {count
              ? "Ready to review your cart?"
              : "Where should your product show up?"}
          </h2>
          <p>
            {count
              ? "You can adjust quantities in your cart and choose products after checkout."
              : "Compare placements and prices. You can pick your dates after checkout."}
          </p>
        </div>
        <div className="ad-actions">
          {count ? (
            <Button
              className="ad-action"
              type="button"
              onClick={() => window.dispatchEvent(new Event(openCartEvent))}
            >
              <ShoppingCart aria-hidden />
              Review cart ({count})
            </Button>
          ) : (
            <Button className="ad-action" asChild>
              <a href="#placements">
                Compare placements <ArrowUp aria-hidden />
              </a>
            </Button>
          )}
          <a href={count ? "#placements" : "#services"} className="ad-how-link">
            {count ? "Explore placements" : "Founder services"}
            <ArrowUpRight size={16} aria-hidden />
          </a>
        </div>
      </div>
    </section>
  )
}

function ProductExample({
  name,
  tagline,
  Icon,
}: {
  name: string
  tagline: string
  Icon: LucideIcon
}) {
  return (
    <div className="ad-feed-row">
      <span>
        <Icon aria-hidden />
      </span>
      <div>
        <strong>{name}</strong>
        <span>{tagline}</span>
      </div>
      <ArrowUp aria-hidden />
    </div>
  )
}

export function FeedExample({ sku = "billboard" }: { sku?: AdSku }) {
  if (sku === "search")
    return (
      <div className="ad-mock ad-search-example">
        <div>
          <Search aria-hidden size={19} />
          uptime monitoring
        </div>
        <div className="ad-search-result">
          <small>Sponsored</small>
          <strong>Beacon</strong>
          <span>Uptime monitoring for websites and APIs.</span>
        </div>
        <div className="ad-search-result">
          <small>Products</small>
          <strong>Signal</strong>
          <span>Status pages with uptime monitoring.</span>
        </div>
        <div className="ad-search-result">
          <strong>Relay</strong>
          <span>Uptime monitoring for scheduled jobs.</span>
        </div>
      </div>
    )
  const title =
    sku === "category"
      ? "Developer tools"
      : sku === "keyword"
        ? "Uptime monitoring"
        : sku === "promoted"
          ? "Explore products"
          : "This week’s launches"
  return (
    <div
      className="ad-mock"
      aria-label={"Example " + titles[sku].toLowerCase()}
    >
      <div className="ad-browser">
        <span>
          <Anchor size={17} aria-hidden />
          Shipyard HQ
        </span>
        <span>shipyardhq.dev</span>
        <div aria-hidden>
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className="ad-screen">
        <div className="ad-screen-heading">{title}</div>
        {sku === "homepage" ? (
          <div className="ad-sponsored-row">
            {spotlightExamples.map(({ name, headline, Icon }) => (
              <ServiceArtwork
                key={name}
                ad={{ ...sampleAd, name, headline }}
                sample
                sampleIcon={Icon}
                compact
              />
            ))}
          </div>
        ) : null}
        <ProductExample
          name="Forma"
          tagline="Draw diagrams with your team"
          Icon={Cuboid}
        />
        {sku !== "homepage" && (
          <ServiceArtwork ad={sampleAd} sample compact={sku !== "billboard"} />
        )}
        <ProductExample
          name="Stackly"
          tagline="One workspace for your API docs"
          Icon={Layers}
        />
        {sku !== "billboard" && (
          <ProductExample
            name="Glow"
            tagline="Collect user feedback in your app"
            Icon={Sparkles}
          />
        )}
      </div>
    </div>
  )
}

// Fragments name the selected product, but navigation should land on the
// section heading even when the mobile card was hidden during prerender.
function useSectionChoice(section: "services" | "placements", initial: Sku) {
  const [active, setActive] = useState(initial)
  useEffect(() => {
    function follow() {
      const value = window.location.hash.slice(1)
      if (isSku(value) && (section === "placements") === isAd(value)) {
        setActive(value)
        document.getElementById(section)?.scrollIntoView({ block: "start" })
      }
    }
    follow()
    window.addEventListener("hashchange", follow)
    return () => window.removeEventListener("hashchange", follow)
  }, [section])
  return [
    active,
    (sku: Sku) => {
      if (window.location.hash === "#" + active)
        window.history.replaceState(null, "", "#" + sku)
      setActive(sku)
    },
  ] as const
}

function useCatalog(offers: Offer[], list: string) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ref.current || !window.IntersectionObserver) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        trackSale(
          "view_item_list",
          offers.map((o) => ({ ...o, quantity: 1 })),
          { item_list_name: list },
        )
        observer.disconnect()
      }
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [offers, list])
  function select(sku: Sku) {
    const offer = offers.find((o) => o.sku === sku)
    if (offer)
      trackSale("select_item", [{ ...offer, quantity: 1 }], {
        item_list_name: list,
      })
  }
  return { ref, select }
}
export function FounderServices({
  children,
  offers,
}: {
  children: ReactNode
  offers: Offer[]
}) {
  const { ref, select } = useCatalog(offers, "Founder services")
  const [active, setActive] = useSectionChoice("services", "article")
  return (
    <>
      <div
        ref={ref}
        className="ad-tabs ad-service-picker"
        role="group"
        aria-label="Choose a founder service"
      >
        {(["article", "directories"] as const).map((sku) => (
          <Button
            variant="ghost"
            type="button"
            key={sku}
            aria-pressed={active === sku}
            aria-controls={sku}
            onClick={() => {
              select(sku)
              setActive(sku)
            }}
          >
            {titles[sku]}
          </Button>
        ))}
      </div>
      <div className="ad-editorial" data-active={active}>
        {children}
      </div>
    </>
  )
}

export function Placements({ offers }: { offers: Offer[] }) {
  const [active, setActive] = useSectionChoice(
    "placements",
    offers[0]?.sku ?? "billboard",
  )
  const { ref, select } = useCatalog(offers, "Advertising")
  const [mobile, setMobile] = useState(false)
  const offer = offers.find((o) => o.sku === active)
  if (!offer || !isAd(offer.sku))
    return <p>Placements are currently unavailable.</p>
  const sku = offer.sku
  const item = details[sku]
  return (
    <>
      <div
        ref={ref}
        className="ad-tabs"
        role="group"
        aria-label="Choose a placement"
      >
        {offers.map((o) => (
          <Button
            id={o.sku}
            key={o.sku}
            variant="ghost"
            type="button"
            aria-pressed={sku === o.sku}
            aria-controls="placement-preview"
            onClick={() => {
              select(o.sku)
              setActive(o.sku)
            }}
          >
            {titles[o.sku]}
          </Button>
        ))}
      </div>
      <div className="ad-presentation" id="placement-preview">
        <div className="ad-stage" data-mobile={mobile || undefined}>
          <div className="ad-toolbar">
            <span>
              <RadioTower aria-hidden size={16} />
              Example campaign
            </span>
            <div>
              {(
                [
                  ["Desktop", Monitor],
                  ["Mobile", Smartphone],
                ] as const
              ).map(([label, Icon], i) => (
                <Button
                  key={label}
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={label + " preview"}
                  aria-pressed={mobile === !!i}
                  onClick={() => setMobile(!!i)}
                >
                  <Icon aria-hidden />
                </Button>
              ))}
            </div>
          </div>
          <div className="ad-device">
            <FeedExample sku={sku} />
          </div>
        </div>
        <article className="ad-details" key={sku}>
          <div className="ad-eyebrow">{item.tag}</div>
          <h3>{titles[sku]}</h3>
          <p>{item.pitch}</p>
          <ul>
            {[...item.features, "View and click reporting"].map((text) => (
              <li key={text}>
                <Check size={17} aria-hidden />
                {text}
              </li>
            ))}
          </ul>
          <AddToCart offer={offer} />
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" variant="ghost" className="ad-toggle">
                <Eye aria-hidden />
                View example
              </Button>
            </DialogTrigger>
            <DialogContent className="advertise ad-example-dialog">
              <DialogTitle>{titles[sku]}</DialogTitle>
              <DialogDescription className="sr-only">
                Example of how this placement appears on Shipyard HQ.
              </DialogDescription>
              <FeedExample sku={sku} />
            </DialogContent>
          </Dialog>
        </article>
      </div>
    </>
  )
}
