import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, screen, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import MemberProductHeaderActions from "@/components/molecules/MemberProductHeaderActions"
import { siteConfig } from "@/lib/siteConfig"

vi.mock("@/actions/member/billing/portal", () => ({
  createBillingPortalAction: vi.fn(),
}))

it("keeps badge and deletion accessible and only offers deletion with an owner action", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const actions = within(node)
  const editPath = "/member/products/example/edit"
  const action = vi.fn()
  try {
    await act(async () =>
      root.render(
        <MemberProductHeaderActions
          editPath={editPath}
          publishedSlug="example"
          deletion={{
            name: "Example",
            logo: "/brand.png",
            website: "studio.example.com",
            hasSubscription: false,
            action,
          }}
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
    const light = dialog.getByRole("button", { name: "Light" })
    const dark = dialog.getByRole("button", { name: "Dark" })
    const download = dialog.getByRole("link", { name: "Download SVG" })
    function expectSelection(button: HTMLElement, theme: string) {
      const path = `/api/embed/products/example?theme=${theme}`
      expect(button).toHaveAttribute("aria-pressed", "true")
      expect(button.querySelector("img")).toHaveAttribute("src", path)
      expect(download).toHaveAttribute("href", path)
      expect(download).toHaveAttribute("download", `example-${theme}-badge.svg`)
      const snippet = new DOMParser().parseFromString(code.value, "text/html")
      expect(snippet.querySelector("a")?.href).toBe(
        new URL("/products/example", siteConfig.url).href,
      )
      expect(snippet.querySelector("a img")?.getAttribute("src")).toBe(
        new URL(path, siteConfig.url).href,
      )
    }
    expectSelection(light, "light")
    expect(dark).toHaveAttribute("aria-pressed", "false")
    expect(window.location.search).not.toContain("celebrate")
    await act(async () => {
      fireEvent.click(dark)
    })
    expectSelection(dark, "dark")
    expect(light).toHaveAttribute("aria-pressed", "false")
    await act(async () => {
      fireEvent.click(dialog.getByRole("button", { name: "Close" }))
    })
    const trigger = actions.getByRole("button", { name: "Delete product" })
    await act(async () => {
      fireEvent.click(trigger)
    })
    const confirmation = screen.getByRole("dialog", {
      name: "Delete Example? studio.example.com",
    })
    expect(confirmation).toHaveAccessibleDescription(
      /listing, media and traffic history.*You can’t undo this/,
    )
    const prompt = within(confirmation)
    expect(prompt.getByAltText("Example logo")).toBeTruthy()
    const cancel = prompt.getByRole("button", { name: "Cancel" })
    expect(cancel).toHaveFocus()
    expect(prompt.queryByText(/recurring charges/)).toBeNull()
    await act(async () => {
      fireEvent.click(cancel)
    })
    expect(action).not.toHaveBeenCalled()
    expect(screen.queryByRole("dialog")).toBeNull()

    await act(async () =>
      root.render(
        <MemberProductHeaderActions
          editPath={editPath}
          publishPath="/member/products/example/upgrade"
        />,
      ),
    )
    expect(actions.queryByRole("button", { name: "Delete product" })).toBeNull()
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

it("warns about billing on an old deletion link and blocks repeat submissions while pending", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const before = location.href
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const request = Promise.withResolvers<{ error: string }>()
  const action = vi.fn(() => request.promise)
  try {
    history.replaceState(
      null,
      "",
      "/member/products/example?tab=keep&delete=1#details",
    )
    await act(async () =>
      root.render(
        <MemberProductHeaderActions
          editPath="/member/products/example/edit"
          deletion={{
            name: "Example",
            logo: null,
            website: "example.com/legacy",
            hasSubscription: true,
            initiallyOpen: true,
            action,
          }}
        />,
      ),
    )
    const confirmation = screen.getByRole("dialog", {
      name: "Delete Example? example.com/legacy",
    })
    expect(confirmation).toHaveAccessibleDescription(
      /won’t cancel recurring charges/,
    )
    const dialog = within(confirmation)
    expect(dialog.getByText("E")).toBeTruthy()
    expect(
      dialog.getByRole("button", { name: "Manage subscription" }),
    ).toBeTruthy()
    const cancel = dialog.getByRole("button", { name: "Cancel" })
    expect(cancel).toHaveFocus()
    expect(action).not.toHaveBeenCalled()
    const confirm = dialog.getByRole("button", { name: "Delete product" })
    await act(async () => {
      fireEvent.click(confirm)
    })
    expect(confirm).toBeDisabled()
    expect(confirm).toHaveAttribute("aria-busy", "true")
    expect(confirm).toHaveAccessibleName("Deleting…")
    expect(cancel).toBeDisabled()
    await act(async () => {
      fireEvent.click(confirm)
      fireEvent.keyDown(document, { key: "Escape" })
    })
    expect(action).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("dialog")).toBeTruthy()
    await act(async () => {
      request.resolve({ error: "Try again." })
    })
    expect(dialog.getByRole("alert")).toHaveTextContent("Try again.")
    expect(confirm).toBeEnabled()
    expect(confirm).toHaveAccessibleName("Delete product")
    await act(async () => {
      fireEvent.click(cancel)
    })
    expect(location.search + location.hash).toBe("?tab=keep#details")
    await act(async () => {
      fireEvent.click(
        within(node).getByRole("button", { name: "Delete product" }),
      )
    })
    expect(screen.queryByRole("alert")).toBeNull()
    action.mockRejectedValueOnce(new TypeError("Failed to fetch"))
    await act(async () => {
      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Delete product",
        }),
      )
    })
    expect(screen.getByRole("alert")).toHaveTextContent(/Refresh to check/)
  } finally {
    act(() => root.unmount())
    node.remove()
    history.replaceState(null, "", before)
    vi.unstubAllGlobals()
  }
})
