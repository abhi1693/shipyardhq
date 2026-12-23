import { browsePathFromParams } from "@/lib/browse/seo"
import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it } from "vitest"

import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"

import { BrowseResultsSkeleton } from "@/components/templates/public/browse/skeleton"
import { DirectoryDetailSkeleton } from "@/components/templates/public/categories/detail/DirectoryDetailSkeleton"
import { DirectorySkeleton } from "@/components/templates/public/common/DirectorySkeleton"
import { DirectorySkeleton as SubmissionSkeleton } from "@/components/templates/public/directories/DirectorySkeleton"
import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"

it.each([
  ["browse", <BrowseResultsSkeleton />, ".browse-sidebar .browse-refinements"],
  ["submission catalog", <SubmissionSkeleton />, ".browse-list .browse-row"],
  ["submission guide", <SubmissionSkeleton guide />, ".sd-panel"],
  ["filtered browse", <TaxonomyDetailSkeleton />, ".browse-refinements"],
  ["category index", <DirectorySkeleton kind="categories" />, "ul li"],
  ["tags index", <DirectorySkeleton kind="tags" />, "ul li"],
  [
    "category",
    <DirectoryDetailSkeleton kind="category" />,
    ".browse-list .browse-row",
  ],
  ["tag", <DirectoryDetailSkeleton kind="tag" />, ".browse-list .browse-row"],
] as const)(
  "reserves the %s layout with a single announcement",
  (_, component, selector) => {
    const node = document.createElement("div")
    node.innerHTML = renderToStaticMarkup(component)
    expect(within(node).getByRole("status")).toHaveTextContent(/^Loading/)
    const pending = node.querySelector('[data-skeleton-region="page"]')
    expect(pending).toHaveAttribute("inert")
    expect(pending?.querySelector(selector)).toBeTruthy()
    expect(pending?.querySelector("[data-shimmer]")).toBeTruthy()
  },
)

it("links to adjacent pages without losing price, query or sort", () => {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(
    <DirectoryPagination
      path="/browse?q=tools&sort=az&maxPrice=9.99&page=2"
      page={2}
      hasMore
    />,
  )
  expect(node.querySelector('[rel="prev"]')).toHaveAttribute(
    "href",
    "/browse?maxPrice=9.99&q=tools&sort=az",
  )
  expect(node.querySelector('[rel="next"]')).toHaveAttribute(
    "href",
    "/browse?maxPrice=9.99&page=3&q=tools&sort=az",
  )
})

it("keeps explicit newest ordering only while searching", () => {
  expect(browsePathFromParams({ sort: "new" })).toBe("/browse")
  expect(browsePathFromParams({ q: "tools", sort: "new" })).toBe(
    "/browse?q=tools&sort=new",
  )
  expect(browsePathFromParams({ q: "tools", sort: "relevance" })).toBe(
    "/browse?q=tools",
  )
})
