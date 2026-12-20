import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, screen, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"

import PublicHeaderAuth from "@/components/layout/headers/public-header-auth"

const useUser = vi.hoisted(() => vi.fn())
const clerk = vi.hoisted(() => ({ status: "loading", signOut: vi.fn() }))
vi.mock("@clerk/nextjs", () => ({
  useUser,
  useClerk: () => clerk,
}))

it("waits for the session, exposes the member menu and clears it on sign out", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const render = () => act(async () => root.render(<PublicHeaderAuth />))

  try {
    useUser.mockReturnValue({ isLoaded: false })
    await render()
    expect(screen.queryByText("Login")).toBeNull()
    expect(node.querySelector("[data-shimmer]")).toHaveClass("size-10")
    expect(screen.getByRole("link", { name: "Account" })).toHaveAttribute(
      "href",
      "/login",
    )

    clerk.status = "error"
    await render()
    expect(node.querySelector("[data-shimmer]")).toBeNull()
    expect(screen.queryByText("Login")).toBeNull()
    const fallback = screen.getByRole("link", { name: "Account" })
    expect(fallback).toHaveAttribute("href", "/login")
    expect(fallback).toHaveClass("size-10")
    expect(fallback.querySelector("svg")).toBeTruthy()

    clerk.status = "ready"
    useUser.mockReturnValue({
      isLoaded: true,
      isSignedIn: true,
      user: { fullName: "Sam Lee" },
    })
    await render()
    expect(screen.queryByText("Login")).toBeNull()
    expect(node.querySelector("[data-shimmer]")).toBeNull()
    const avatar = screen.getByRole("button", { name: /^Account menu/ })
    expect(avatar).toHaveTextContent("SL")
    await act(async () => {
      fireEvent.keyDown(avatar, { key: "Enter" })
    })
    const menu = within(screen.getByRole("menu"))
    expect(menu.getByText("Sam Lee")).toBeVisible()
    expect(menu.getByRole("menuitem", { name: "Workspace" })).toHaveAttribute(
      "href",
      "/member/products",
    )
    expect(
      menu.getByRole("menuitem", { name: "Account settings" }),
    ).toHaveAttribute("href", "/member/account/profile")
    const logout = Promise.withResolvers<void>()
    clerk.signOut.mockReturnValueOnce(logout.promise)
    await act(async () => {
      fireEvent.click(menu.getByRole("menuitem", { name: "Sign out" }))
    })
    expect(
      menu.getByRole("menuitem", { name: "Signing out…", busy: true }),
    ).toHaveAttribute("data-shimmer")
    expect(avatar).toHaveAttribute("aria-busy", "true")
    expect(clerk.signOut).toHaveBeenCalledOnce()
    await act(async () => logout.reject(new Error("Network failure")))
    expect(menu.getByRole("alert")).toHaveTextContent("Couldn’t sign out")
    expect(
      menu.getByRole("menuitem", { name: "Sign out" }),
    ).not.toHaveAttribute("data-shimmer")
    expect(avatar).not.toHaveAttribute("aria-busy")

    useUser.mockReturnValue({ isLoaded: true, isSignedIn: false, user: null })
    await render()
    expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute(
      "href",
      "/login",
    )
    expect(screen.queryByRole("button", { name: /^Account menu/ })).toBeNull()
    expect(screen.queryByText("Sam Lee")).toBeNull()
  } finally {
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})
