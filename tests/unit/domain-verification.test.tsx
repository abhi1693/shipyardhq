import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, screen } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import { DomainVerificationPanel } from "@/components/molecules/DomainVerificationPanel"

const actions = vi.hoisted(() => ({
  getVerificationRecordAction: vi.fn(
    async () => "prod-verif-shipyard-123456789abc",
  ),
  checkDomainTxtAction: vi.fn(),
  verifyProductDomainAction: vi.fn(),
}))
vi.mock("@/actions/products/actions", () => actions)

it("keeps the current verification status visible when the listing's DNS controls are closed", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  try {
    await act(async () =>
      root.render(
        <DomainVerificationPanel
          collapsible
          website="https://app.example.com"
          productId="product"
          record="prod-verif-example"
          verified={false}
        />,
      ),
    )
    const panel = node.querySelector("details")!
    const summary = panel.querySelector("summary")!
    expect(panel.open).toBe(false)
    expect(summary.textContent).toContain("example.com")
    expect(summary.textContent).toContain("Verify")
    fireEvent.click(summary)
    expect(panel.open).toBe(true)
    actions.verifyProductDomainAction.mockResolvedValueOnce({ success: true })
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Verify domain" }))
    })
    expect(actions.verifyProductDomainAction).toHaveBeenCalledWith("product")
    expect(screen.getByRole("button", { name: "Recheck DNS" })).toBeTruthy()
    fireEvent.click(summary)
    expect(panel.open).toBe(false)
    expect(summary.textContent).toContain("Verified")
  } finally {
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})

it("shows the root host before checking, handles propagation and preserves status on a failed recheck", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const result = vi.fn()
  const click = async (name: string) => {
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name }))
    })
  }
  try {
    const website = "https://app.example.co.uk/signup"
    await act(async () =>
      root.render(
        <DomainVerificationPanel
          website={website}
          verified={false}
          onResult={result}
        />,
      ),
    )
    expect(screen.getAllByText("example.co.uk").length).toBeGreaterThan(0)
    expect(screen.getByText("prod-verif-shipyard-123456789abc")).toBeTruthy()
    expect(actions.checkDomainTxtAction).not.toHaveBeenCalled()
    actions.checkDomainTxtAction
      .mockResolvedValueOnce({ success: false })
      .mockResolvedValueOnce({ success: true })
    await click("Verify domain")
    expect(screen.getByText(/Record not found yet/)).toBeTruthy()
    await click("Check again")
    expect(screen.getByText("Verified")).toBeTruthy()
    expect(result).toHaveBeenLastCalledWith(
      true,
      "prod-verif-shipyard-123456789abc",
    )
    await act(async () =>
      root.render(
        <DomainVerificationPanel
          key="edit"
          website={website}
          productId="product"
          verified={true}
          onResult={result}
        />,
      ),
    )
    actions.verifyProductDomainAction.mockResolvedValueOnce({
      error: "DNS unavailable",
    })
    await click("Recheck DNS")
    expect(screen.getByRole("alert").textContent).toBe("DNS unavailable")
    expect(screen.getByText("Verified")).toBeTruthy()
    expect(result).toHaveBeenCalledTimes(2)
  } finally {
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})
