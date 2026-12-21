import { type ComponentProps } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import type { HandleSSOCallback } from "@clerk/nextjs"
import { afterEach, expect, it, vi } from "vitest"
import SsoCallbackPage from "@/app/(auth)/sso-callback/page"

type Callbacks = ComponentProps<typeof HandleSSOCallback>
const replace = vi.hoisted(() => vi.fn())
let callbacks: Callbacks
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }))
vi.mock("@/components/layout/providers", () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}))
vi.mock("@clerk/nextjs", () => ({
  HandleSSOCallback: (props: Callbacks) => {
    callbacks = props
    return <div id="clerk-captcha" />
  },
}))

afterEach(() => window.history.replaceState(null, "", "/"))

function renderCallback(destination?: string) {
  const params = new URLSearchParams({ intent: "signUp" })
  if (destination) params.set("redirect_url", destination)
  window.history.replaceState(null, "", "/sso-callback?" + params)
  expect(
    renderToStaticMarkup(<SsoCallbackPage />).match(/id="clerk-captcha"/g),
  ).toHaveLength(1)
}

const destination = "/member/products?tab=new&draft=1#details"
it.each([
  [destination, destination],
  [undefined, "/member"],
  ["//outside.example", "/member"],
  ["/\\outside.example", "/member"],
  ["https://outside.example", "/member"],
])("decorates the safe app destination for %s", (value, expected) => {
  renderCallback(value)
  const decorateUrl = vi.fn(() => "/decorated")
  type Navigation = Parameters<Callbacks["navigateToApp"]>[0]
  callbacks.navigateToApp({ session: {} as Navigation["session"], decorateUrl })
  expect(decorateUrl).toHaveBeenCalledWith(expected)
  expect(replace).toHaveBeenCalledWith("/decorated")
})

it("preserves the destination for incomplete sign-in and sign-up", () => {
  renderCallback(destination)
  callbacks.navigateToSignIn()
  callbacks.navigateToSignUp()
  expect(replace.mock.calls).toEqual([
    ["/login?redirect_url=" + encodeURIComponent(destination)],
    ["/register?redirect_url=" + encodeURIComponent(destination)],
  ])
})
