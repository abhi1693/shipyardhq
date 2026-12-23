import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import GuidesPage from "@/app/(public)/guides/page"
import { GuidePage } from "@/components/templates/public/guides/GuidePage"
import { GUIDES } from "@/lib/guides/catalog"

vi.mock("@/components/organisms/PromotedListing", () => ({
  PromotedListing: ({ asListItem }: { asListItem?: boolean }) =>
    asListItem ? (
      <li data-placement="promoted" />
    ) : (
      <div data-placement="promoted" />
    ),
}))

it("keeps the promotion after three guides without changing editorial order", () => {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(<GuidesPage />)
  expect(page.querySelectorAll(".guide-cards")).toHaveLength(1)
  expect(page.querySelector(".guide-policy")).toBeNull()
  expect(page.querySelectorAll("[data-placement]")).toHaveLength(1)
  expect(page.querySelector(".guide-cards > li:nth-child(4)")).toHaveAttribute(
    "data-placement",
    "promoted",
  )
  expect(
    Array.from(
      page.querySelectorAll(".guide-card h2"),
      (node) => node.textContent,
    ),
  ).toEqual(GUIDES.map((guide) => guide.title))
})

it("puts one article promotion between the intro and the contents", () => {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(
    <GuidePage
      guide={GUIDES[0]}
      sponsorships={<div data-placement="promoted" />}
    />,
  )
  expect(page.querySelectorAll("[data-placement]")).toHaveLength(1)
  expect(
    page.querySelector(
      ".guide-reader-intro + [data-placement] + .guide-contents-rail",
    ),
  ).not.toBeNull()
})
