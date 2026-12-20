// @vitest-environment node
import { NextRequest, type NextFetchEvent } from "next/server"
import { describe, expect, it, vi } from "vitest"

const { auth, redirectToSignIn } = vi.hoisted(() => {
  const redirectToSignIn = vi.fn()
  const auth = Object.assign(vi.fn(), { protect: vi.fn() })
  return { auth, redirectToSignIn }
})
vi.mock("@clerk/nextjs/server", () => ({
  clerkMiddleware:
    (
      handler: (
        session: typeof auth,
        req: NextRequest,
      ) => Promise<Response | undefined>,
    ) =>
    (req: NextRequest) =>
      handler(auth, req),
}))
vi.mock("@dualmark/nextjs", () => ({
  createDualmarkMiddleware: () => () => new Response(),
}))
vi.mock("@/lib/dualmark", () => ({
  dualmarkConfig: {},
  DUALMARK_INTERNAL_NAMESPACE: "md",
}))

import proxy from "../../proxy"

function visit(path: string) {
  return proxy(
    new NextRequest("https://shipyard.example" + path),
    {} as NextFetchEvent,
  )
}

describe("member navigation", () => {
  it("sends guests at the old root to sign-in with a relative products destination", async () => {
    auth.mockResolvedValueOnce({ userId: null, redirectToSignIn })
    redirectToSignIn.mockReturnValueOnce(
      Response.redirect("https://shipyard.example/login"),
    )
    await visit("/member?source=navbar")
    expect(redirectToSignIn).toHaveBeenCalledWith({
      returnBackUrl: "/member/products?source=navbar",
    })
  })
  it.each(["/member", "/member/overview"])(
    "redirects a signed-in member from %s straight to products",
    async (path) => {
      auth.mockResolvedValueOnce({ userId: "member" })
      const response = await visit(path + "?source=navbar")
      expect(response?.headers.get("location")).toBe(
        "https://shipyard.example/member/products?source=navbar",
      )
    },
  )
  it("checks member navigation before rendering and leaves the login page public", async () => {
    await visit("/login")
    expect(auth.protect).not.toHaveBeenCalled()
    await visit("/member/products/add?websiteUrl=https%3A%2F%2Fexample.com")
    expect(auth.protect).toHaveBeenCalledOnce()
  })
})
