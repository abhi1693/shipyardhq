import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { fireEvent, screen } from "@testing-library/dom"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SidebarProvider, SidebarTrigger } from "@/components/atoms/sidebar"
import { Input } from "@/components/atoms/input"

import AppSidebar from "@/components/layout/sidebar"
import { UnsavedChangesDialog } from "@/components/molecules/UnsavedChangesDialog"
const { push } = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock("@/hooks/useBillingPortal", () => ({ useBillingPortal: vi.fn() }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/member/products/edit",
}))
const media = Object.assign(new EventTarget(), { matches: false })
const host = document.createElement("div")
let root: Root
function resize(mobile: boolean) {
  act(() => {
    media.matches = mobile
    media.dispatchEvent(new Event("change"))
  })
}
function render(defaultOpen = true, discard?: () => void) {
  act(() =>
    root.render(
      <SidebarProvider defaultOpen={defaultOpen}>
        <AppSidebar billing={null} />
        {discard && <UnsavedChangesDialog dirty discard={discard} />}
        <SidebarTrigger />
        <Input aria-label="Listing field" />
      </SidebarProvider>,
    ),
  )
  return screen.getByRole("button", { name: "Toggle Sidebar" })
}
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("matchMedia", () => media)
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  media.matches = false
  vi.unstubAllGlobals()
})
describe("member navigation", () => {
  it("keeps the mobile drawer closed on return from desktop without losing input", () => {
    media.matches = true
    const trigger = render()
    const input = screen.getByRole("textbox")
    fireEvent.input(input, { target: { value: "Keep this" } })
    act(() => {
      fireEvent.click(trigger)
    })
    expect(screen.getByRole("dialog")).toBeVisible()
    resize(false)
    expect(screen.queryByRole("dialog")).toBeNull()
    resize(true)
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.getByRole("textbox")).toHaveValue("Keep this")
    expect(
      screen.getByRole("button", { name: "Toggle Sidebar" }),
    ).toHaveAttribute("aria-expanded", "false")
  })
  it("closes the drawer before asking whether to discard unsaved changes", async () => {
    media.matches = true
    const discard = vi.fn()
    const trigger = render(true, discard)
    for (const action of ["Keep editing", "Discard changes"]) {
      await act(async () => {
        fireEvent.click(trigger)
      })
      await act(async () => {
        fireEvent.click(screen.getByRole("link", { name: "Products" }))
      })
      expect(trigger).toHaveAttribute("aria-expanded", "false")
      expect(screen.getByRole("dialog")).toHaveAccessibleName(
        "Discard unsaved changes?",
      )
      expect(push).not.toHaveBeenCalled()
      expect(discard).not.toHaveBeenCalled()
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: action }))
      })
    }
    expect(discard).toHaveBeenCalledOnce()
    expect(push).toHaveBeenCalledWith("/member/products")
  })
  it("respects the desktop preference, and leaves keyboard shortcuts to form fields", () => {
    const trigger = render(false)
    expect(trigger).toHaveAttribute("aria-expanded", "false")
    const shortcut = { key: "b", ctrlKey: true }
    act(() => {
      fireEvent.keyDown(screen.getByRole("textbox"), shortcut)
    })
    expect(trigger).toHaveAttribute("aria-expanded", "false")
    act(() => {
      fireEvent.keyDown(document.body, shortcut)
    })
    expect(trigger).toHaveAttribute("aria-expanded", "true")
    expect(document.cookie).toContain("sidebar_state=true")
  })
})
