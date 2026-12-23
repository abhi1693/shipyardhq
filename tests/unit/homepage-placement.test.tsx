import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import { Placement } from "@/components/molecules/Placement"
import { openCartEvent, saveCart } from "@/hooks/useServiceCart"
import { commerceEvent } from "@/lib/analytics/commerce"
import { sampleAd } from "@/components/molecules/ServiceArtwork"

const offer = {
  sku: "homepage",
  priceCents: 4900,
  days: 7,
  units: 1,
  capacity: 3,
  version: 7,
  enabled: false,
} as const
const host = document.createElement("div")
let root: ReturnType<typeof createRoot>
async function mount({
  sku = "homepage",
  status = 200,
  available = true,
  missing = false,
  live = false,
  enabled = false,
}: {
  sku?: "homepage" | "billboard" | "promoted"
  status?: number
  available?: boolean
  missing?: boolean
  live?: boolean
  enabled?: boolean
} = {}) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  saveCart([])
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json(
        live
          ? [
              {
                id: "paid",
                endsAt: Date.now() + 60000,
                creative: sampleAd,
                token: "token",
              },
            ]
          : [],
        { status },
      ),
    ),
  )
  root = createRoot(host)
  await act(async () =>
    root.render(
      <Placement
        sku={sku}
        samplePrice={
          missing ? undefined : { offer: { ...offer, sku, enabled }, available }
        }
      />,
    ),
  )
}
afterEach(async () => {
  await act(async () => root.unmount())
  saveCart([])
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
it.each([{ missing: true }, { status: 503 }])(
  "shows no sample without prices or successful delivery %o",
  async (options) => {
    await mount(options)
    expect(host.querySelector("[data-sample]")).toBeNull()
  },
)
it("shares one item across all three examples and opens the drawer on every click", async () => {
  await mount()
  const events = vi.spyOn(window, "dispatchEvent")
  const buttons = host.querySelectorAll<HTMLButtonElement>(
    "button[data-sample]",
  )
  expect(
    [...host.querySelectorAll(".campaign-link .promo-identity")].map(
      (n) => n.textContent,
    ),
  ).toEqual(["Beacon", "Forma", "Stackly"])
  expect(buttons).toHaveLength(3)
  expect(host.querySelector("dialog,button button")).toBeNull()
  expect(buttons[0].querySelector(".promo-price")).toHaveTextContent(
    "$49 / 7 days",
  )
  expect(buttons[0]).toHaveAccessibleName(
    /Preview price.*Add Homepage spotlight to cart/,
  )
  for (const b of buttons) await act(async () => b.click())
  expect(
    [...buttons].map((b) => b.querySelector(".promo-price")?.textContent),
  ).toEqual(["In cart", "In cart", "In cart"])
  expect(JSON.parse(localStorage.getItem("shipyard.services.v1")!)).toEqual([
    { sku: "homepage", quantity: 1, version: 7 },
  ])
  expect(
    events.mock.calls.filter(([e]) => e.type === openCartEvent),
  ).toHaveLength(3)
  expect(
    events.mock.calls.filter(([e]) => e.type === commerceEvent),
  ).toHaveLength(1)
  await act(async () => saveCart([]))
  expect(buttons[1].querySelector(".promo-price")).toHaveTextContent(
    "$49 / 7 days",
  )
})
it("opens the cart directly from the billboard price without a preview", async () => {
  await mount({ sku: "billboard", enabled: true })
  expect(host.querySelector("a,dialog,button button")).toBeNull()
  const events = vi.spyOn(window, "dispatchEvent")
  const price = host.querySelector<HTMLElement>("button .promo-cta")!
  expect(price).toHaveTextContent("$49 / 7 days")
  await act(async () => price.click())
  expect(price).toHaveTextContent("In cart")
  expect(
    events.mock.calls.filter(([e]) => e.type === openCartEvent),
  ).toHaveLength(1)
  expect(JSON.parse(localStorage.getItem("shipyard.services.v1")!)).toEqual([
    { sku: "billboard", version: 7, quantity: 1 },
  ])
})
it("disables unavailable placements", async () => {
  await mount({ available: false, enabled: true })
  expect(host.querySelector("button[data-sample]")).toBeDisabled()
  expect(host.querySelector(".promo-price")).toHaveTextContent("Unavailable")
})
it("preserves the advertiser destination for a paid campaign", async () => {
  await mount({ live: true })
  expect(host.querySelector('a[rel~="sponsored"]')).toHaveAttribute(
    "href",
    sampleAd.destination,
  )
  expect(host.querySelector("button")).toBeNull()
})
it("keeps promoted examples distinct from paid delivery and adds one unit", async () => {
  await mount({ sku: "promoted", enabled: true })
  const sample = host.querySelector<HTMLButtonElement>(
    'button[data-sample="promoted"]',
  )!
  expect(sample).toHaveTextContent("Sample ad")
  expect(sample).toHaveTextContent("$49 / 7 days")
  expect(host.querySelector("a")).toBeNull()
  await act(async () => sample.click())
  expect(JSON.parse(localStorage.getItem("shipyard.services.v1")!)).toEqual([
    { sku: "promoted", version: 7, quantity: 1 },
  ])
})
