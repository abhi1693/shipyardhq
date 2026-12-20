import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"

import PublicMobileMenu from "@/components/layout/headers/public-mobile-menu"
import {
  SearchResultsSkeleton,
  SearchStartup,
} from "@/components/molecules/SiteSearchLoading"

it("renders the mobile menu trigger on the server before the viewport is known", () => {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(<PublicMobileMenu />)
  expect(
    within(node).getByRole("button", { name: "Open menu" }),
  ).toHaveAttribute("aria-expanded", "false")
})

it("keeps a close control available and replaces a failed search load with retry", () => {
  const node = document.createElement("div")
  const view = within(node)
  const actions = { close: vi.fn(), retry: vi.fn() }
  node.innerHTML = renderToStaticMarkup(
    <SearchStartup failed={false} {...actions} />,
  )
  expect(view.getByRole("status")).toHaveTextContent("Loading search")
  expect(
    view.getByRole("button", { name: "Close search" }).closest("[inert]"),
  ).toBeNull()
  expect(node.querySelector("[inert] [data-shimmer]")).toBeTruthy()

  node.innerHTML = renderToStaticMarkup(<SearchStartup failed {...actions} />)
  expect(view.getByRole("alert")).toHaveTextContent("Search couldn’t load")
  expect(view.getByRole("button", { name: "Try again" })).toBeEnabled()
  expect(node.querySelector("[data-shimmer]")).toBeNull()
})

it("does not present loading rows as selectable search results", () => {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(<SearchResultsSkeleton />)
  expect(node.querySelector('[slot="pending-results"]')).toHaveAttribute(
    "aria-hidden",
    "true",
  )
  expect(node.querySelectorAll("[data-shimmer]")).toHaveLength(6)
  expect(node.querySelector("a, [role=option]")).toBeNull()
})
