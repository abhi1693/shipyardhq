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

it("puts one article promotion after the worked example", () => {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(
    <GuidePage
      guide={GUIDES[0]}
      sponsorships={<div data-placement="promoted" />}
    />,
  )
  expect(page.querySelectorAll("[data-placement]")).toHaveLength(1)
  expect(
    page.querySelector(".guide-example + .guide-promotion > [data-placement]"),
  ).not.toBeNull()
})

it("renders the full article with a single reading time and no mode switch", () => {
  const guide = GUIDES[0]
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(<GuidePage guide={guide} />)
  expect(page.querySelector(".guide-byline")).toHaveTextContent(
    `${guide.readingMinutes} min read`,
  )
  expect(page.querySelector('article input[type="radio"]')).toBeNull()
  for (const section of guide.sections) {
    const body = page.querySelector(`article section[id="${section.id}"]`)
    expect(
      Array.from(body!.querySelectorAll(":scope > p"), (p) => p.textContent),
    ).toEqual([section.summary, ...section.paragraphs])
  }
})
