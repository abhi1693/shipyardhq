import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, screen, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import MemberProductHeaderActions from "@/components/molecules/MemberProductHeaderActions"

it("opens the badge directly and only links to deletion when the owner path is provided", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const actions = within(node)
  const editPath = "/member/products/example/edit"
  const deletePath = "/member/products/example/delete"
  try {
    await act(async () =>
      root.render(
        <MemberProductHeaderActions
          editPath={editPath}
          publishedSlug="example"
          deletePath={deletePath}
        />,
      ),
    )
    await act(async () => {
      fireEvent.click(
        actions.getByRole("button", { name: "Get listing badge" }),
      )
    })
    const dialog = within(screen.getByRole("dialog", { name: "Listing badge" }))
    const code = dialog.getByRole("textbox", {
      name: "Embed code",
    }) as HTMLTextAreaElement
    expect(code.readOnly).toBe(true)
    expect(code.value).toContain('/products/example"')
    expect(code.value).toContain("/api/embed/products/example?theme=light")
    expect(window.location.search).not.toContain("celebrate")
    const dark = dialog.getByRole("button", { name: /dark/i })
    await act(async () => {
      fireEvent.click(dark)
    })
    expect(dark).toHaveAttribute("aria-pressed", "true")
    expect(code.value).toContain("/api/embed/products/example?theme=dark")
    await act(async () => {
      fireEvent.click(dialog.getByRole("button", { name: "Close" }))
    })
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
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})

it("celebrates once and preserves other URL state when returning to the listing", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const before = location.href
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  try {
    history.replaceState(
      null,
      "",
      "/member/products/example?planId=keep&celebrate=1#details",
    )
    await act(async () =>
      root.render(
        <MemberProductHeaderActions
          editPath="/member/products/example/edit"
          publishedSlug="example"
          celebrate
        />,
      ),
    )
    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Your listing is live",
    )
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Close" }))
    })
    expect(location.search + location.hash).toBe("?planId=keep#details")
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Get listing badge" }))
    })
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Listing badge")
    expect(location.search + location.hash).toBe("?planId=keep#details")
  } finally {
    act(() => root.unmount())
    node.remove()
    history.replaceState(null, "", before)
    vi.unstubAllGlobals()
  }
})
