import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { fireEvent, within } from "@testing-library/dom"
import { it, expect, vi } from "vitest"

import { FilterForm, FilterLink } from "@/components/molecules/FilterNavigation"

const navigation = vi.hoisted(() => ({ push: vi.fn(), pending: false }))
vi.mock("next/navigation", () => ({ useRouter: () => navigation }))
vi.mock("next/link", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/link")>()),
  useLinkStatus: () => ({ pending: navigation.pending }),
}))

it("only adds an out-of-flow indicator to a pending link and preserves its label", () => {
  const node = document.createElement("div")
  for (const pending of [false, true, false]) {
    navigation.pending = pending
    node.innerHTML = renderToStaticMarkup(
      <FilterLink href="/member/products?status=draft">Drafts</FilterLink>,
    )
    const link = within(node).getByRole("link", { name: "Drafts" })
    expect(link).toHaveAttribute("href", "/member/products?status=draft")
    const marker = link.querySelector("[data-filter-progress]")
    if (pending) {
      expect(marker).toHaveAttribute("data-shimmer")
      expect(marker).toHaveAttribute("aria-hidden", "true")
      expect(marker).toHaveClass("absolute")
    } else expect(marker).toBeNull()
  }
})

it("keeps submitted filters available for the duration of the search", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const { promise, resolve } = Promise.withResolvers<void>()
  navigation.push.mockReturnValueOnce(promise)
  try {
    act(() =>
      root.render(
        <FilterForm action="/member/products" role="search">
          <input defaultValue="light & dark" name="q" />
          <input type="hidden" name="status" value="draft" />
          <input type="hidden" name="sort" value="updated" />
        </FilterForm>,
      ),
    )
    const form = within(node).getByRole("search")
    expect(form).toHaveAttribute("action", "/member/products")
    await act(async () => {
      fireEvent.submit(form)
    })
    expect(navigation.push).toHaveBeenCalledWith(
      "/member/products?q=light+%26+dark&status=draft&sort=updated",
      { scroll: false },
    )
    expect(form).toHaveAttribute("aria-busy", "true")
    expect(form.querySelector("[data-filter-progress]")).not.toBeNull()
    await act(async () => resolve())
    expect(form.querySelector("[data-filter-progress]")).toBeNull()
    expect(within(form).getByRole("textbox")).toHaveValue("light & dark")
  } finally {
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})
