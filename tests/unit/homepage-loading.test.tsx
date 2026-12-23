import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it } from "vitest"

import {
  HighlightsSkeleton,
  LaunchEditionSkeleton,
} from "@/components/templates/public/homepage/LaunchSkeletons"
import { LaunchEdition } from "@/components/templates/public/homepage/LaunchEdition"
import {
  LaunchHero,
  EditionBrowseLink,
} from "@/components/templates/public/homepage/LaunchHero"

it("keeps the launch shortcut and its destination available before counts arrive", () => {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(
    <>
      <EditionBrowseLink />
      <LaunchEditionSkeleton />
      <HighlightsSkeleton />
    </>,
  )
  const view = within(node)
  expect(view.getByRole("link", { name: "New on Shipyard" })).toHaveAttribute(
    "href",
    "#launch-board",
  )
  expect(node.querySelector("#launch-board")).toBeTruthy()
  expect(node.querySelector(".edition-count-label [data-shimmer]")).toBeTruthy()
  expect(node.querySelectorAll(".edition-sidebar-product")).toHaveLength(3)
  expect(
    node.querySelector(".edition-row .edition-logo[data-shimmer]"),
  ).toBeTruthy()
  expect(view.getAllByRole("status")).toHaveLength(2)
  node.innerHTML = renderToStaticMarkup(<EditionBrowseLink launchCount={0} />)
  expect(view.queryByRole("link")).toBeNull()
  expect(node.querySelector("[data-shimmer]")).toBeNull()
})

it("leads with a listing form until launches are available", () => {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(<LaunchHero count={0} />)
  expect(within(node).getByRole("form")).toHaveAccessibleName(
    "Start a product listing",
  )
  expect(node).not.toHaveTextContent("0 launches")
  node.innerHTML = renderToStaticMarkup(<LaunchHero count={1} />)
  expect(within(node).getByRole("link", { name: /1 launch/ })).toHaveAttribute(
    "href",
    "#launch-board",
  )
  expect(node.querySelector("form")).toBeNull()
})

it("sends quiet-week visitors to recent products without a weekly count", () => {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(<LaunchHero count={0} hasRecent />)
  const view = within(node)
  expect(
    view.getByRole("link", { name: "Browse recent launches" }),
  ).toHaveAttribute("href", "#launch-board")
  expect(view.getByRole("link", { name: "List your product" })).toHaveAttribute(
    "href",
    "/member/products/add",
  )
  expect(node.querySelector("form,.edition-count-label")).toBeNull()
  expect(node).not.toHaveTextContent("0 launches")
})

it("replaces the illustrative listing with dated products without counting them this week", () => {
  const node = document.createElement("div")
  const empty = { week: "2026-12-21", currentWeek: "2026-12-21", items: [] }
  node.innerHTML = renderToStaticMarkup(<LaunchEdition {...empty} />)
  expect(node).toHaveTextContent("Example listing")
  expect(node.querySelector(".edition-example a")).toBeNull()
  expect(node.querySelector(".edition-example strong")).toHaveTextContent(
    "Your product",
  )
  expect(node.querySelector(".edition-example")).not.toHaveTextContent(
    /Stackly|Developer tools|Free/,
  )
  node.innerHTML = renderToStaticMarkup(
    <LaunchEdition
      {...empty}
      recent={[
        {
          slug: "test",
          name: "Test",
          logo: "",
          tagline: null,
          launchedAt: new Date("2026-12-01"),
        },
      ]}
    />,
  )
  expect(node).toHaveTextContent("Recently launched")
  expect(node).not.toHaveTextContent(/No launches|0 tools/i)
  expect(
    within(node).getByRole("link", { name: "Browse all products" }),
  ).toHaveAttribute("href", "/browse")
  expect(node.querySelector("time")).toHaveTextContent("Dec 1, 2026")
  expect(
    node.querySelector(".edition-example, [data-product-feed-section=weekly]"),
  ).toBeNull()
})
