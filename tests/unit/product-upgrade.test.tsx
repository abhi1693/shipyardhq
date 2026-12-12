import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, screen } from "@testing-library/dom"
import { afterEach, expect, it, vi } from "vitest"
import type { PublicPlan } from "@/actions/public/plans/actions"
import { ProductUpgradeProvisioning } from "@/components/templates/member/products/ProductUpgradeProvisioning"

vi.mock("@/actions/member/products/actions", () => ({
  choosePlanAction: vi.fn(),
  choosePlanForCheckout: vi.fn(),
}))
vi.mock("@/actions/member/billing/portal", () => ({
  createBillingPortalAction: vi.fn(),
}))
vi.mock("@/components/molecules/ProductBadgeCelebrationDialog", () => ({
  default: () => null,
}))

function plan(slug: string, name: string, price: number, key: string) {
  return {
    slug,
    id: slug,
    name,
    price,
    externalId: price ? slug : null,
    isDefault: !price,
    type: "one_time_price",
    boostForDays: 14,
    features: [{ id: key, name: key, key, enabled: true }],
  } as PublicPlan
}
const free = plan("free", "Free", 0, "analytics.basic")
const featured = plan("featured", "Featured", 999, "priorityPlacement")
const subscription: PublicPlan = {
  ...featured,
  id: "monthly",
  type: "recurring_price",
  priceSuffix: "per month",
  price: 899,
}
const partner = plan(
  "featured-partner",
  "Partner",
  2499,
  "homepageFeaturedPartner",
)
const weekly: PublicPlan = {
  ...plan("weekly-sponsor", "Weekly sponsorship", 4900, "heroWeeklySpot"),
  externalId: null,
  type: "recurring_price",
  priceSuffix: "per week",
}
const tag = plan("tag-sponsor", "Tag sponsor", 900, "tagSponsor")
const pro = {
  ...plan("pro", "Pro", 2499, "heroWeeklySpot"),
  features: [...partner.features, ...weekly.features],
}
const node = document.createElement("div")
let root: ReturnType<typeof createRoot>
function render(
  currentPlan = free,
  requestedId?: string,
  taken: string[] = [],
  held: { slot: string; planId: string }[] = [],
  status = "published",
  additional: PublicPlan[] = [],
  activeExtras: string[] = [],
) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  document.body.append(node)
  root = createRoot(node)
  act(() =>
    root.render(
      <ProductUpgradeProvisioning
        product={{
          name: "Sample",
          logo: "",
          id: "sample",
          tagline: "Example",
          status,
          category: "Music",
          keywords: ["Music", "Audio", "Audio tools"],
        }}
        plans={[
          free,
          featured,
          subscription,
          partner,
          weekly,
          pro,
          tag,
          ...additional,
        ]}
        activeExtras={activeExtras}
        inventory={{
          taken,
          own: held.map((row) => ({
            ...row,
            baseId: held[0].planId,
            partial: false,
            productId: "sample",
            grantId: null,
          })),
        }}
        currentPlan={currentPlan}
        requestedId={requestedId}
        subscriptionLocked={currentPlan === subscription}
        checkoutAttemptId="test"
        redirectPath="/product"
        errorRedirectPath="/upgrade"
        productPublicPath="/sample"
        assignedAt={null}
        boostEndsAt={null}
        traffic={null}
      />,
    ),
  )
}
afterEach(() => {
  act(() => root.unmount())
  node.remove()
  vi.unstubAllGlobals()
})
const selected = () =>
  node.querySelector<HTMLInputElement>("input[name=planId]")?.value
it("keeps individual placements distinct and matches the selected billing interval at checkout", () => {
  render(free, partner.id)
  expect(selected()).toBeUndefined()
  expect(screen.getByRole("radio", { name: "Free" })).toBeChecked()
  act(() => {
    fireEvent.click(screen.getByLabelText("After 4 · Right"))
  })
  expect(selected()).toBe(partner.id)
  expect(node.querySelector("input[name=position]")).toHaveValue("partner:4:2")
  act(() => fireEvent.click(screen.getByText("Remove selection")))
  expect(node.querySelectorAll('a[href^="mailto:"]')).toHaveLength(0)
  act(() => {
    fireEvent.click(screen.getByRole("radio", { name: "Featured" }))
  })
  expect(selected()).toBe(featured.id)
  act(() => {
    fireEvent.click(screen.getByText("Subscription"))
  })
  expect(selected()).toBe(subscription.id)
  expect(screen.getByText("Renews every month")).toBeTruthy()
  act(() => {
    fireEvent.click(screen.getByRole("radio", { name: "Free" }))
  })
  expect(selected()).toBeUndefined()
})
it("keeps sponsorships visible while preventing duplicate purchases", () => {
  render(subscription)
  expect(selected()).toBeUndefined()
  expect(screen.getByText("Manage subscription")).toBeTruthy()
  expect(node.querySelectorAll('a[href^="mailto:"]')).toHaveLength(0)
  expect(screen.getByText("Weekly sponsor")).toBeTruthy()
  expect(screen.queryByText("Tag sponsor")).toBeNull()
  act(() => fireEvent.click(screen.getByText("One-time")))
  expect(screen.queryByText("Weekly sponsor")).toBeNull()
  act(() =>
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Featured partner · After product 4",
      }),
    ),
  )
  act(() => fireEvent.click(screen.getByLabelText("After 4 · Left")))
  expect(selected()).toBe(partner.id)
  expect(screen.getByText("Manage subscription")).toBeTruthy()
  expect(node.querySelector("input[name=position]")).toHaveValue("partner:4:1")
})

it("does not substitute a different checkout for an unconfigured sponsorship", () => {
  render(free, weekly.id)
  expect(selected()).toBeUndefined()
  expect(screen.getAllByText("$49").length).toBeGreaterThan(0)
  expect(screen.queryByText(/enquire/i)).toBeNull()
  expect(screen.getByRole("checkbox", { name: "Weekly sponsor" })).toBeChecked()
  act(() => {
    fireEvent.click(screen.getByRole("radio", { name: "Featured" }))
  })
  expect(selected()).toBeUndefined()
  act(() => fireEvent.click(screen.getByText("Remove selection")))
  expect(selected()).toBe(subscription.id)
})

it("replaces the previous weekly card when another is picked", () => {
  render(free, weekly.id)
  const first = screen.getByRole("radio", { name: /1 · Home/ })
  const second = screen.getByRole("radio", { name: /2 · Home/ })
  act(() => fireEvent.click(first))
  act(() => fireEvent.click(second))
  expect(first).not.toBeChecked()
  expect(second).toBeChecked()
})

it("charges just the package and requires one available position per benefit", () => {
  render(free, pro.id, ["partner:4:1"])
  expect(screen.queryByRole("checkbox", { name: "Weekly sponsor" })).toBeNull()
  expect(screen.getByLabelText(/After 4 · Left/)).toBeDisabled()
  act(() => {
    fireEvent.click(screen.getByLabelText(/2 · Home/))
  })
  expect(selected()).toBeUndefined()
  act(() => {
    fireEvent.click(screen.getByLabelText(/After 28 · Right/))
  })
  expect(selected()).toBe(pro.id)
  act(() => {
    fireEvent.click(screen.getByLabelText(/After 76 · Left/))
  })
  expect(new FormData(node.querySelector("form")!).getAll("position")).toEqual([
    "weekly:2",
    "partner:76:1",
  ])
  act(() => {
    fireEvent.click(screen.getByRole("radio", { name: "Free" }))
  })
  expect(node.querySelector("input[name=position]")).toBeNull()
})

it("combines a launch package, two tags and one side of a partner row at their exact total", () => {
  render(free, featured.id)
  act(() =>
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Featured partner · After product 4",
      }),
    ),
  )
  act(() => fireEvent.click(screen.getByLabelText("After 4 · Right")))
  expect(screen.getByRole("radio", { name: "Featured" })).toBeChecked()
  act(() => fireEvent.click(screen.getByLabelText("After 4 · Left")))
  act(() =>
    fireEvent.click(screen.getByRole("checkbox", { name: "Tag sponsor" })),
  )
  act(() => fireEvent.click(screen.getByLabelText("music")))
  act(() => fireEvent.click(screen.getByLabelText("audio")))
  expect(node.querySelectorAll("form")).toHaveLength(1)
  const data = new FormData(node.querySelector("form")!)
  expect(data.getAll("planId")).toEqual([featured.id, tag.id, partner.id])
  expect(data.getAll("position")).toEqual([
    "tag:music",
    "tag:audio",
    "partner:4:1",
  ])
  expect(screen.getByText("$52.98")).toBeTruthy()
  act(() =>
    fireEvent.click(screen.getByRole("button", { name: "Remove Tag sponsor" })),
  )
  expect(screen.getByText("$34.98")).toBeTruthy()
  const updated = new FormData(node.querySelector("form")!)
  expect(updated.getAll("planId")).toEqual([featured.id, partner.id])
  expect(updated.getAll("position")).toEqual(["partner:4:1"])
  expect(
    screen.getByRole("checkbox", { name: "Tag sponsor" }),
  ).not.toBeChecked()
})
it("searches tags without losing the checkout selection or enabling booked spots", () => {
  render(subscription, tag.id, ["tag:audio"])
  const input = screen.getByRole("searchbox", {
    name: "Search sponsorship tags",
  })
  act(() => fireEvent.change(input, { target: { value: "#AuDiO" } }))
  expect(screen.queryByRole("checkbox", { name: "music" })).toBeNull()
  expect(
    screen.getByRole("checkbox", { name: "audio · Booked" }),
  ).toBeDisabled()
  act(() =>
    fireEvent.click(screen.getByRole("checkbox", { name: "audio tools" })),
  )
  act(() => fireEvent.change(input, { target: { value: "unknown-tag" } }))
  expect(screen.getByText(/No matching tags/)).toBeTruthy()
  expect(screen.getByText("Selected tag · audio tools")).toBeTruthy()
  expect(selected()).toBe(tag.id)
  expect(node.querySelector("input[name=position]")).toHaveValue(
    "tag:audio tools",
  )
  act(() => fireEvent.change(input, { target: { value: "" } }))
  expect(screen.getByRole("checkbox", { name: "audio tools" })).toBeChecked()
})

it("shows the full catalog with a held tag selected and only resumes the original cart", () => {
  render(free, tag.id, ["tag:audio"], [{ slot: "tag:music", planId: tag.id }])
  expect(screen.getByRole("radio", { name: "Free" })).toBeChecked()
  expect(screen.getByRole("radio", { name: "Featured" })).toBeEnabled()
  expect(screen.getByRole("radio", { name: "Pro" })).toBeEnabled()
  expect(screen.queryByRole("checkbox", { name: "Weekly sponsor" })).toBeNull()
  expect(
    screen.getByRole("checkbox", {
      name: "Featured partner · After product 4",
    }),
  ).toBeEnabled()
  expect(screen.getByRole("checkbox", { name: "Tag sponsor" })).toBeChecked()
  expect(screen.getByRole("checkbox", { name: "music" })).toBeChecked()
  expect(
    screen.getByRole("checkbox", { name: "audio · Booked" }),
  ).toBeDisabled()
  expect(screen.getByRole("button", { name: "Resume checkout" })).toBeEnabled()
  act(() =>
    fireEvent.click(screen.getByRole("checkbox", { name: "audio tools" })),
  )
  expect(node.querySelector("form")).toBeNull()
  act(() =>
    fireEvent.click(
      screen.getByRole("button", { name: "View previous checkout" }),
    ),
  )
  expect(new FormData(node.querySelector("form")!).getAll("position")).toEqual([
    "tag:music",
  ])
})

it("keeps each billing mode's spots separate when switching back and forth", () => {
  render(free, featured.id)
  act(() =>
    fireEvent.click(screen.getByRole("checkbox", { name: "Tag sponsor" })),
  )
  act(() => fireEvent.click(screen.getByLabelText("music")))
  const ids = () => new FormData(node.querySelector("form")!).getAll("planId")
  expect(ids()).toEqual([featured.id, tag.id])
  act(() => fireEvent.click(screen.getByText("Subscription")))
  expect(screen.queryByText("Tag sponsor")).toBeNull()
  expect(screen.getByText("Weekly sponsor")).toBeTruthy()
  expect(ids()).toEqual([subscription.id])
  act(() => fireEvent.click(screen.getByText("One-time")))
  expect(screen.queryByText("Weekly sponsor")).toBeNull()
  expect(ids()).toEqual([featured.id, tag.id])
})

it("keeps free publishing primary when leaving a held checkout", () => {
  render(free, tag.id, [], [{ slot: "tag:music", planId: tag.id }], "draft")
  act(() => fireEvent.click(screen.getByText("Subscription")))
  const summary = node.querySelector("#plan-summary")!
  expect(summary.querySelectorAll(".member-primary")).toHaveLength(1)
  expect(screen.getByText("Publish for free")).toBeEnabled()
  expect(selected()).toBe(free.id)
  expect(screen.queryByText("Selection total")).toBeNull()
  act(() => fireEvent.click(screen.getByText("View previous checkout")))
  expect(selected()).toBe(tag.id)
  expect(screen.getByText("Resume checkout")).toBeEnabled()
})

it("offers every standalone placement in both modes and charges only the chosen recurring rows", () => {
  const rows = [
    partner,
    ...[2, 3, 4].map((i) =>
      plan(
        "featured-partner-row-" + i,
        "Partner",
        999,
        "homepageFeaturedPartner",
      ),
    ),
  ]
  const category = plan(
    "category-sponsor",
    "Category sponsor",
    1900,
    "categorySponsor",
  )
  const recurring = [...rows, category, tag].map((p) => ({
    ...p,
    id: p.id + "-recurring",
    slug: p.slug + "-recurring",
    type: "recurring_price" as const,
    priceSuffix: "per week",
  }))
  const once = plan(
    "weekly-sponsor-once",
    "Weekly sponsorship",
    4900,
    "heroWeeklySpot",
  )
  render(free, free.id, [], [], "published", [
    ...rows.slice(1),
    category,
    ...recurring,
    once,
  ])
  expect(screen.getAllByRole("checkbox")).toHaveLength(7)
  act(() => fireEvent.click(screen.getByText("Subscription")))
  expect(screen.getAllByRole("checkbox")).toHaveLength(7)
  for (const after of [4, 28]) {
    act(() =>
      fireEvent.click(
        screen.getByRole("checkbox", {
          name: "Featured partner · After product " + after,
        }),
      ),
    )
    act(() =>
      fireEvent.click(screen.getByLabelText("After " + after + " · Right")),
    )
  }
  const data = new FormData(node.querySelector("form")!)
  expect(data.getAll("planId")).toEqual([
    "featured-partner-recurring",
    "featured-partner-row-2-recurring",
  ])
  expect(data.getAll("position")).toEqual(["partner:4:2", "partner:28:2"])
  expect(screen.getAllByText("Renews every week")).toHaveLength(2)
})
it("lets a Free listing manage an active sponsorship subscription", () => {
  render(free, free.id, [], [], "published", [], [weekly.id])
  expect(screen.getByText("Manage subscription")).toBeEnabled()
})
