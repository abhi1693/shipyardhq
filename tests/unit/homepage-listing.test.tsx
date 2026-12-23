import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import {
  ListingForm,
  ListingPreviewName,
  ListingPreviewProvider,
} from "@/components/templates/public/homepage/ListingForm"
import { navigateDocument } from "@/lib/ui/navigateDocument"

vi.mock("@/lib/ui/navigateDocument", () => ({ navigateDocument: vi.fn() }))

it("checks domains before sign-in and keeps a single submission in flight until navigation", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  const view = within(host)
  const request = Promise.withResolvers<void>()
  vi.mocked(navigateDocument).mockReturnValueOnce(request.promise)
  try {
    act(() =>
      root.render(
        <ListingPreviewProvider>
          <ListingForm />
          <ListingPreviewName />
        </ListingPreviewProvider>,
      ),
    )
    const form = view.getByRole("form")
    const field = view.getByRole("textbox")
    const button = view.getByRole("button")
    function enter(value: string) {
      act(() => {
        fireEvent.change(field, { target: { value } })
      })
    }
    function submit() {
      act(() => {
        fireEvent.submit(form)
      })
    }
    expect(form).toHaveAttribute("method", "get")
    expect(form).toHaveAttribute("action", "/member/products/add")
    expect(host.querySelector("strong")).toHaveTextContent("Your product")
    enter("https://APP.example.org/")
    expect(host.querySelector("strong")).toHaveTextContent(/^app.example.org$/)
    enter("")
    expect(host.querySelector("strong")).toHaveTextContent("Your product")
    enter("https://example.org/test")
    expect(host.querySelector("strong")).toHaveTextContent("Your product")
    submit()
    expect(field).toHaveFocus()
    expect(field).toHaveAccessibleDescription(
      /domain or subdomain without a path/,
    )
    expect(navigateDocument).not.toHaveBeenCalled()
    enter(" app.example.org ")
    expect(view.queryByRole("alert")).toBeNull()
    submit()
    expect(button).toHaveAttribute("data-shimmer")
    expect(button).toBeDisabled()
    expect(field).toHaveAttribute("readonly")
    submit()
    expect(navigateDocument).toHaveBeenCalledOnce()
    const target = new URL(vi.mocked(navigateDocument).mock.calls[0][0])
    expect(target.origin).toBe(location.origin)
    expect(target.pathname).toBe("/member/products/add")
    expect(target.searchParams.get("websiteUrl")).toBe("app.example.org")
    await act(async () => request.resolve())
    expect(button).toBeEnabled()
    expect(field).toHaveValue(" app.example.org ")
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})
