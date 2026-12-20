import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it } from "vitest"

import { PublicProductDetailSkeleton } from "@/components/templates/public/products/detail/skeleton"

it("reserves the visit action, gallery, story and facts without blocking directory navigation", () => {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(<PublicProductDetailSkeleton />)
  const view = within(node)
  expect(view.getByRole("status")).toHaveTextContent("Loading product")
  expect(
    view.getByRole("link", { name: "Browse products" }).closest("[inert]"),
  ).toBeNull()
  const region = node.querySelector("main [data-skeleton-region]")
  expect(region).toHaveAttribute("inert")
  for (const selector of [
    ".profile-logo",
    ".profile-visit",
    ".profile-gallery-frame",
    ".profile-thumbnail",
    ".profile-section [data-skeleton]",
    ".profile-facts [data-skeleton]",
  ]) {
    expect(region?.querySelector(selector)).toHaveAttribute("data-shimmer")
  }
  expect(region?.querySelector("button, a, input")).toBeNull()
  expect(
    node.querySelector("[data-public-ad-slot], .profile-footer"),
  ).toBeNull()
})
