import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { fireEvent, screen } from "@testing-library/dom"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import PublicHeaderAuth from "@/components/layout/headers/public-header-auth"

const session = vi.hoisted(() => ({ signedIn: false }))
vi.mock("@clerk/nextjs", () => ({
  ClerkProvider: ({ children }: { children: ReactNode }) => (
    <div data-testid="clerk">{children}</div>
  ),
  SignOutButton: ({ children }: { children: ReactNode }) => children,
  useUser: () => ({
    isSignedIn: session.signedIn,
    user: session.signedIn ? { fullName: "Alex Doe" } : null,
  }),
}))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

async function renderHeader(signedIn: boolean) {
  session.signedIn = signedIn
  await act(async () => root.render(<PublicHeaderAuth />))
}

it("swaps Login for the member dropdown as the Clerk session changes", async () => {
  await renderHeader(false)
  expect(screen.getByTestId("clerk")).toContainElement(
    screen.getByRole("link", { name: "Sign in" }),
  )
  await renderHeader(true)
  expect(screen.queryByText("Login")).toBeNull()
  const trigger = screen.getByRole("button", { name: "Open account menu" })
  await act(async () => {
    fireEvent.keyDown(trigger, { key: "Enter" })
  })
  for (const name of ["Dashboard", "My Products", "Account", "Sign out"]) {
    expect(screen.getByRole("menuitem", { name })).toBeInTheDocument()
  }
  await renderHeader(false)
  expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/login",
  )
})

it.each([true, false])(
  "shows mobile Login only to guests (signed in: %s)",
  async (signedIn) => {
    await renderHeader(signedIn)
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Open menu" }))
    })
    expect(screen.getByRole("dialog")).toHaveTextContent("Submit product")
    expect(screen.getByRole("dialog").textContent?.includes("Login")).toBe(
      !signedIn,
    )
  },
)
