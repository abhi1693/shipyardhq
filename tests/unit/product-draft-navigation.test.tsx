import { Activity, act, StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, screen } from "@testing-library/dom"
import { afterEach, expect, it, vi } from "vitest"
import Starter from "@/components/pages/products/ProductDraftStarter"

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  remove: vi.fn(),
  router: { replace: vi.fn() },
}))
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }))
vi.mock("@/actions/product-drafts/actions", () => ({
  createProductDraft: mocks.create,
  deleteProductDraftAction: mocks.remove,
}))
afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})
it("allows another submission after Next restores the Add product page", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const show = async (visible: boolean) => {
    await act(async () =>
      root.render(
        <StrictMode>
          <Activity mode={visible ? "visible" : "hidden"}>
            <Starter mode="member" />
          </Activity>
        </StrictMode>,
      ),
    )
  }
  try {
    mocks.create
      .mockResolvedValueOnce({ draftId: "abc" })
      .mockResolvedValueOnce({ error: "Invalid website" })
    await show(true)
    const submit = async (url: string) => {
      await act(async () => {
        fireEvent.change(screen.getByLabelText("Product website"), {
          target: { value: url },
        })
        fireEvent.submit(
          screen.getByRole("button", { name: "Create draft" }).closest("form")!,
        )
      })
    }
    await submit("example.com")
    expect(mocks.router.replace).toHaveBeenCalledWith(
      "/member/products/add/abc/configuration?start=1",
    )
    await show(false)
    await show(true)
    expect(screen.queryByText("Preparing your draft…")).toBeNull()
    await submit("second.test")
    expect(mocks.create).toHaveBeenCalledTimes(2)
    expect(screen.getByRole("alert").textContent).toBe("Invalid website")
  } finally {
    act(() => root.unmount())
    node.remove()
  }
})

import Form from "@/components/pages/products/ProductDraftStepForm"
import { mergeDraftPayload } from "@/lib/productWizard/draft"
vi.mock("@/actions/products/actions", () => ({}))
it("keeps manual entry available while importing and after a 503, without retrying on restore", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const show = async (visible: boolean) => {
    await act(async () =>
      root.render(
        <StrictMode>
          <Activity mode={visible ? "visible" : "hidden"}>
            <Form
              start
              mode="member"
              draftId="draft"
              updatedAt={new Date(0).toISOString()}
              productId="product"
              step="configuration"
              initialValues={mergeDraftPayload({
                websiteUrl: "https://example.com",
              })}
            />
          </Activity>
        </StrictMode>,
      ),
    )
  }
  const request = Promise.withResolvers<Response>()
  vi.stubGlobal(
    "fetch",
    vi.fn(() => request.promise),
  )
  try {
    await show(true)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
    })
    const name = screen.getByPlaceholderText(
      "Enter product name",
    ) as HTMLInputElement
    expect(name.closest("[hidden]")).toBeNull()
    const autofill = screen.getByRole("button", {
      name: "AI Autofill",
      busy: true,
    }) as HTMLButtonElement
    expect(autofill.disabled).toBe(true)
    expect(screen.queryByText("Stop autofill")).toBeNull()
    expect(screen.queryByText(/Reading your website/)).toBeNull()
    act(() => {
      autofill.click()
      fireEvent.change(name, { target: { value: "Calendar" } })
    })
    expect(fetch).toHaveBeenCalledTimes(1)
    await act(async () =>
      request.resolve(Response.json({ error: "Unavailable" }, { status: 503 })),
    )
    expect(
      screen.getByRole("button", { name: "Continue" }).hasAttribute("disabled"),
    ).toBe(false)
    expect(name.value).toBe("Calendar")
    expect(autofill.disabled).toBe(false)
    expect(autofill.getAttribute("aria-busy")).toBe("false")
    await show(false)
    await show(true)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
    })
    expect(fetch).toHaveBeenCalledTimes(1)
    const website = screen.getByLabelText("Website URL") as HTMLInputElement
    await act(async () => {
      fireEvent.change(website, { target: { value: "app.example.com/test" } })
      fireEvent.focusOut(website)
    })
    expect(website.value).toBe("https://app.example.com/test")
    expect(screen.getByText(/domain or subdomain without a path/)).toBeTruthy()
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "AI Autofill" }))
    })
    expect(fetch).toHaveBeenCalledTimes(1)
    act(() => {
      fireEvent.change(website, { target: { value: "app.example.com" } })
    })
    expect(screen.queryByText(/without a path/)).toBeNull()
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({
        needsProductDetails: true,
        suggestion: { name: "Suggested name" },
      }),
    )
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "AI Autofill" }))
    })
    expect(
      screen.getByRole("dialog", { name: "Tell us about your product" }),
    ).toBeTruthy()
    act(() => {
      fireEvent.click(screen.getByText("Write it myself"))
    })
    expect(name.value).toBe("Calendar")
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(
      screen
        .getByRole("button", { name: "AI Autofill", busy: false })
        .hasAttribute("disabled"),
    ).toBe(false)
    act(() => {
      fireEvent.click(screen.getByText("Write with AI"))
    })
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(fetch).toHaveBeenCalledTimes(2)
  } finally {
    act(() => root.unmount())
    node.remove()
  }
})

it("updates the draft preview once the details dialog closes", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const originalPath = location.href
  try {
    await act(async () =>
      root.render(
        <Form
          initialPanel="configuration"
          mode="member"
          draftId="draft"
          updatedAt={new Date(0).toISOString()}
          productId="product"
          step="configuration"
          initialValues={mergeDraftPayload({
            name: "Calendar",
            websiteUrl: "https://example.com",
            description: "Original summary",
          })}
        />,
      ),
    )
    const changeName = (value: string) =>
      fireEvent.change(screen.getByPlaceholderText("Enter product name"), {
        target: { value },
      })
    await act(async () => {
      changeName("Calendar Pro")
      fireEvent.change(screen.getByPlaceholderText(/Describe a real task/), {
        target: { value: "Updated summary" },
      })
    })
    expect(node.querySelector("h1")).toHaveTextContent("Calendar")
    expect(node).toHaveTextContent("Original summary")
    expect(node).not.toHaveTextContent("Updated summary")
    const close = () =>
      screen.getByText("Close", { selector: "button" }).click()
    await act(async () => close())
    expect(node.querySelector("h1")).toHaveTextContent("Calendar Pro")
    expect(node).toHaveTextContent("Updated summary")

    await act(async () => screen.getByRole("button", { name: "Edit" }).click())
    await act(async () => {
      changeName("Team planner")
    })
    expect(node.querySelector("h1")).toHaveTextContent("Calendar Pro")
    await act(async () => close())
    expect(node.querySelector("h1")).toHaveTextContent("Team planner")
  } finally {
    act(() => root.unmount())
    node.remove()
    history.replaceState(null, "", originalPath)
  }
})

it("keeps Resume separate and confirms deletion with retry on failure", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  const click = async (name: string) => {
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name }))
    })
  }
  try {
    await act(async () =>
      root.render(
        <Starter
          mode="member"
          drafts={[
            {
              id: "draft",
              title: "Calendar",
              updated: "Jan 4",
              step: "configuration",
            },
          ]}
        />,
      ),
    )
    await click("Delete draft for Calendar")
    const confirmation = screen.getByRole("dialog", {
      name: "Delete draft? Calendar",
    })
    expect(confirmation).toHaveAccessibleDescription(/You can’t undo this/)
    expect(screen.getByRole("button", { name: "Keep draft" })).toHaveFocus()
    await click("Keep draft")
    expect(mocks.remove).not.toHaveBeenCalled()
    expect(screen.getByText("Resume").closest("a")).toBeTruthy()
    mocks.remove
      .mockResolvedValueOnce({ error: "Try again" })
      .mockResolvedValueOnce({ error: null })
    await click("Delete draft for Calendar")
    await click("Delete draft")
    expect(screen.getByRole("alert").textContent).toBe("Try again")
    await click("Delete draft")
    expect(mocks.remove).toHaveBeenCalledWith("draft", false)
    expect(screen.queryByRole("dialog")).toBeNull()
  } finally {
    act(() => root.unmount())
    node.remove()
  }
})

import { FormProvider, useForm } from "react-hook-form"
import Step1 from "@/app/(member)/member/products/shared/step1"
import { PLATFORMS } from "@/lib/productWizard/constants"

it.each([true, false])(
  "autofill sends only the URL and preserves existing choices (prefilled %s)",
  async (prefilled) => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    const node = document.createElement("div")
    document.body.append(node)
    const root = createRoot(node)
    const before = prefilled
      ? {
          categoryId: "design",
          categoryIds: ["design"],
          alternativeIds: ["mine"],
          pricingModel: "one_time",
          startingPriceCents: 9900,
          currencyCode: "CAD",
        }
      : {}
    const after = {
      categoryId: "writing",
      categoryIds: ["writing", "testing"],
      alternativeIds: ["alt"],
      pricingModel: "subscription",
      startingPriceCents: 1250,
      currencyCode: "USD",
    }
    let read: () => unknown
    function FormFields() {
      const form = useForm({
        defaultValues: mergeDraftPayload({
          websiteUrl: "https://example.com",
          ...before,
        }),
      })
      read = form.getValues
      return (
        <FormProvider {...form}>
          <Step1 part="details" platforms={PLATFORMS} enableAutofill />
        </FormProvider>
      )
    }
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ suggestion: after })),
    )
    try {
      await act(async () => root.render(<FormFields />))
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "AI Autofill" }))
      })
      expect(fetch).toHaveBeenCalledOnce()
      expect(
        JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body)),
      ).toEqual({ url: "https://example.com" })
      expect(read!()).toMatchObject(prefilled ? before : after)
    } finally {
      act(() => root.unmount())
      node.remove()
    }
  },
)
