import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it } from "vitest"

import {
  HighlightsSkeleton,
  LaunchEditionSkeleton,
} from "@/components/templates/public/homepage/LaunchSkeletons"
import { EditionBrowseLink } from "@/components/templates/public/homepage/LaunchHero"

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
