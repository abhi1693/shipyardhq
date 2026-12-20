import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"

import MemberAccountProfile from "@/components/pages/MemberAccountProfile"

const clerk = vi.hoisted(() => ({ loaded: false, status: "loading" }))
vi.mock("@clerk/nextjs", () => ({
  useClerk: () => clerk,
  useUser: () => ({
    user: { emailAddresses: [], externalAccounts: [] },
    isLoaded: true,
  }),
  useReverification: vi.fn(),
}))
vi.mock("next/navigation", () => ({ useRouter: vi.fn() }))
vi.mock("@/actions/member/account/actions", () => ({
  deleteCurrentMemberAccountAction: vi.fn(),
  refreshMemberProfileAction: vi.fn(),
}))

it("keeps account settings usable without announcing unavailable providers while they load", () => {
  const node = document.createElement("div")
  function render() {
    node.innerHTML = renderToStaticMarkup(
      <MemberAccountProfile
        profile={{
          email: "member@example.com",
          role: "member",
          createdAt: "2026-01-01",
        }}
      />,
    )
  }
  render()
  const view = within(node)
  expect(view.getByRole("status")).toHaveTextContent(
    "Loading sign-in providers",
  )
  expect(view.getByRole("button", { name: "Add email" })).toBeEnabled()
  expect(view.queryByText("No sign-in providers available.")).toBeNull()
  expect(node.querySelectorAll("[inert] [data-shimmer]")).toHaveLength(2)
  clerk.status = "error"
  render()
  expect(view.getByRole("alert")).toHaveTextContent(
    "Sign-in providers couldn’t load",
  )
  expect(view.getByRole("button", { name: "Reload page" })).toBeEnabled()
  expect(node.querySelector("[data-shimmer]")).toBeNull()
  clerk.status = "ready"
  clerk.loaded = true
  render()
  expect(view.getByText("No sign-in providers available.")).toBeTruthy()
  expect(node.querySelector("[data-shimmer]")).toBeNull()
})
