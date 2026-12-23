import { act } from "react"
import { createRoot } from "react-dom/client"
import { within } from "@testing-library/dom"
import { it, expect, vi } from "vitest"
import PublicHeaderAccount from "@/components/layout/headers/public-header-account"

vi.mock("@/components/layout/headers/public-header-auth", () => ({
  PublicAccountProvider: () => <span>Checking session</span>,
}))

it.each(["__session", "__session_site", "__client_uat", "__client_uat_site"])(
  "starts the account provider only after a session hint from %s",
  async (name) => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    const host = document.createElement("div")
    document.body.append(host)
    const root = createRoot(host)
    try {
      document.cookie = "__client_uat=0; path=/"
      await act(async () => root.render(<PublicHeaderAccount />))
      expect(within(host).getByRole("link", { name: "Login" })).toHaveAttribute(
        "href",
        "/login",
      )
      document.cookie = name + "=1234; path=/"
      await act(async () => {
        window.dispatchEvent(new Event("focus"))
        await vi.dynamicImportSettled()
      })
      expect(host).toHaveTextContent("Checking session")
      expect(within(host).queryByText("Login")).toBeNull()
    } finally {
      act(() => root.unmount())
      host.remove()
      for (const key of [name, "__client_uat"])
        document.cookie = key + "=; Max-Age=0; path=/"
      vi.unstubAllGlobals()
    }
  },
)
