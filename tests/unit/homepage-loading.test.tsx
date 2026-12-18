import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it } from "vitest"

import {
  HighlightsSkeleton,
  LaunchEditionSkeleton,
} from "@/components/templates/public/homepage/LaunchSkeletons"
import { SponsorShelfSkeleton } from "@/components/templates/public/homepage/SponsorShelfSkeleton"
import { EditionBrowseLink } from "@/components/templates/public/homepage/LaunchHero"
import { weeklySponsorSlots } from "@/lib/homepage/feed-constants"

it("reserves the same sponsor grid on the homepage and in guides", () => {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(<SponsorShelfSkeleton />)
  const grid = node.querySelector(".edition-sponsor-grid")
  expect(grid).toHaveAttribute("inert")
  expect(
    grid?.querySelectorAll(".edition-card-art[data-shimmer]"),
  ).toHaveLength(weeklySponsorSlots)
  expect(grid?.querySelectorAll(".edition-card-body")).toHaveLength(
    weeklySponsorSlots,
  )
  expect(within(node).getByRole("status")).toHaveTextContent(
    "Loading weekly sponsors",
  )
  expect(within(node).queryByRole("link")).toBeNull()
})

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
  expect(view.getByRole("link")).toHaveTextContent("0 launches")
  expect(node.querySelector("[data-shimmer]")).toBeNull()
})
