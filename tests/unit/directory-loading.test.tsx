import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"

import { getProductFeedPage } from "@/actions/public/products/feedPage"
import { BrowseProductRowsClient } from "@/components/templates/public/browse/BrowseProductRowsClient"
import { BrowsePageSkeleton } from "@/components/templates/public/browse/skeleton"
import { DirectoryDetailSkeleton } from "@/components/templates/public/categories/detail/DirectoryDetailSkeleton"
import { DirectorySkeleton } from "@/components/templates/public/common/DirectorySkeleton"
import { DirectorySkeleton as SubmissionSkeleton } from "@/components/templates/public/directories/DirectorySkeleton"
import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"

vi.mock("@/actions/public/products/feedPage", () => ({
  getProductFeedPage: vi.fn(),
}))

it.each([
  ["browse", <BrowsePageSkeleton />, ".browse-sidebar .browse-refinements"],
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

it("keeps loaded rows, prevents duplicate requests and releases the placeholders for retry", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const product = {
    id: "one",
    slug: "one",
    name: "One",
    logo: "",
    tagline: "Already listed",
    createdAt: "2026-09-08T00:00:00Z",
    categories: [],
  }
  const { promise, reject } =
    Promise.withResolvers<Awaited<ReturnType<typeof getProductFeedPage>>>()
  vi.mocked(getProductFeedPage)
    .mockReturnValueOnce(promise)
    .mockResolvedValueOnce({
      items: [{ ...product, id: "two", slug: "two", name: "Two" }],
      hasMore: false,
    })
  try {
    await act(async () =>
      root.render(
        <BrowseProductRowsClient
          initialProducts={[product]}
          initialPage={2}
          initialHasMore
          pageSize={3}
          searchParams={{}}
        />,
      ),
    )
    const view = within(node)
    const button = view.getByRole("button", { name: "Load more" })
    await act(async () => {
      button.click()
      button.click()
    })
    expect(getProductFeedPage).toHaveBeenCalledTimes(1)
    expect(view.getByText("One")).toBeVisible()
    expect(node.querySelectorAll("[inert] .browse-row")).toHaveLength(3)
    expect(button).toBeDisabled()
    await act(async () => reject(new Error("offline")))
    expect(node.querySelector("[data-shimmer]")).toBeNull()
    expect(view.getByRole("alert")).toHaveTextContent("Please try again")
    expect(button).toBeEnabled()
    await act(async () => button.click())
    expect(view.getByText("One")).toBeVisible()
    expect(view.getByText("Two")).toBeVisible()
    expect(node.querySelector("[data-shimmer]")).toBeNull()
    expect(view.queryByRole("alert")).toBeNull()
  } finally {
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})
