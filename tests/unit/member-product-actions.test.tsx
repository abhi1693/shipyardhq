import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import MemberProductHeaderActions from "@/components/molecules/MemberProductHeaderActions"
import { BADGE_CELEBRATION_EVENT } from "@/components/molecules/ProductBadgeCelebrationGate"

it("opens the badge directly and only links to deletion when the owner path is provided", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const actions = within(node)
  const openBadge = vi.fn()
  window.addEventListener(BADGE_CELEBRATION_EVENT, openBadge)
  const editPath = "/member/products/example/edit"
  const deletePath = "/member/products/example/delete"
  try {
    await act(async () =>
      root.render(
        <MemberProductHeaderActions
          editPath={editPath}
          publicPath="/products/example"
          deletePath={deletePath}
        />,
      ),
    )
    fireEvent.click(actions.getByRole("button", { name: "Get listing badge" }))
    expect(openBadge).toHaveBeenCalledTimes(1)
    expect(
      actions
        .getByRole("link", { name: "Delete product" })
        .getAttribute("href"),
    ).toBe(deletePath)

    await act(async () =>
      root.render(
        <MemberProductHeaderActions
          editPath={editPath}
          publishPath="/member/products/example/upgrade"
        />,
      ),
    )
    expect(actions.queryByRole("link", { name: "Delete product" })).toBeNull()
    expect(actions.queryByRole("link", { name: "View listing" })).toBeNull()
    expect(
      actions.queryByRole("button", { name: "Get listing badge" }),
    ).toBeNull()
    expect(
      actions
        .getByRole("link", { name: "Finish publishing" })
        .getAttribute("href"),
    ).toBe("/member/products/example/upgrade")
    expect(actions.getByRole("link", { name: "Edit listing" })).toBeTruthy()
  } finally {
    window.removeEventListener(BADGE_CELEBRATION_EVENT, openBadge)
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})
