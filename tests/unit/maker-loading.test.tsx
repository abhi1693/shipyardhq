import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"

import { MakerFeed } from "@/components/templates/public/users/MakerFeed"
import { MakersSkeleton } from "@/components/templates/public/users/MakersSkeleton"
import { SkeletonRegion } from "@/components/atoms/skeleton"

it.each([
  [true, "All makers", ".maker-profile-heading", ".browse-row"],
  [false, "Meet the makers", ".makers-grid", ".maker-card"],
] as const)(
  "reserves the maker layout and keeps navigation available (profile %s)",
  (profile, title, header, row) => {
    const node = document.createElement("div")
    node.innerHTML = renderToStaticMarkup(<MakersSkeleton profile={profile} />)
    const view = within(node)
    expect(view.getByRole("status")).toHaveTextContent(/Loading maker/)
    expect(view.getByText(title).closest("[inert]")).toBeNull()
    expect(view.getByRole("link", { name: "Browse products" })).toHaveAttribute(
      "href",
      "/browse",
    )
    const region = node.querySelector('[data-skeleton-region="page"]')
    expect(region?.querySelector(header)).toBeTruthy()
    expect(region?.querySelector(row + " [data-shimmer]")).toBeTruthy()
    expect(node.querySelector(".makers-rail [data-shimmer]")).toBeTruthy()
  },
)

it("lets keyboard users recover without automatic retries or duplicate rows", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("IntersectionObserver", undefined)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const page = {
    items: [{ id: "a" }, { id: "b" }, { id: "b" }],
    hasMore: false,
    nextPage: null,
  }
  const { promise, reject } = Promise.withResolvers<typeof page>()
  const fetchPage = vi
    .fn()
    .mockReturnValueOnce(promise)
    .mockResolvedValueOnce(page)
  try {
    await act(async () =>
      root.render(
        <MakerFeed
          initialItems={[{ id: "a" }]}
          initialPage={2}
          initialHasMore
          fetchPage={fetchPage}
          placeholder={
            <SkeletonRegion label="Loading makers">pending</SkeletonRegion>
          }
        >
          {(items) => (
            <ul>
              {items.map((item) => (
                <li key={item.id}>{item.id}</li>
              ))}
            </ul>
          )}
        </MakerFeed>,
      ),
    )
    const view = within(node)
    const trigger = view.getByRole("button", { name: "Load more" })
    await act(async () => {
      trigger.click()
      trigger.click()
    })
    expect(fetchPage).toHaveBeenCalledTimes(1)
    expect(fetchPage).toHaveBeenCalledWith(2)
    expect(trigger).toBeDisabled()
    expect(view.getByRole("status")).toHaveTextContent("Loading makers")
    expect(view.getByText("a")).toBeVisible()
    await act(async () => reject(new Error("offline")))
    expect(view.queryByRole("status")).toBeNull()
    expect(view.getByRole("alert")).toHaveTextContent("Please try again")
    await act(async () =>
      view.getByRole("button", { name: "Try again" }).click(),
    )
    expect(fetchPage).toHaveBeenLastCalledWith(2)
    expect(
      view.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["a", "b"])
    expect(view.queryByRole("alert")).toBeNull()
    expect(view.queryByRole("button")).toBeNull()
  } finally {
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})
