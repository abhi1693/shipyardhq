import { act } from "react"
import { createRoot } from "react-dom/client"
import { FormProvider, useForm } from "react-hook-form"
import { fireEvent, screen, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import { ListingChoiceField } from "@/components/pages/products/_components/ListingChoiceField"

const choices = ["Design", "Analytics", "Marketing", "Automation"].map(
  (name) => ({ name, id: name.toLowerCase() }),
)
function Listing() {
  const form = useForm({
    defaultValues: { categoryId: "design", categoryIds: ["design"] },
  })
  return (
    <FormProvider {...form}>
      <ListingChoiceField name="categoryIds" />
    </FormProvider>
  )
}

it("stages category choices, keeps selections available while filtering and applies the primary category", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ items: choices, next: null })),
  )
  const settle = () =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
    })
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  async function click(element: HTMLElement) {
    await act(async () => {
      fireEvent.click(element)
    })
  }
  try {
    await act(async () => root.render(<Listing />))
    const trigger = screen.getByLabelText("Categories")
    await click(trigger)
    await settle()
    const picker = within(screen.getByRole("dialog"))
    await click(picker.getByRole("button", { name: "Analytics" }))
    await click(picker.getByRole("button", { name: "Marketing" }))
    expect(picker.getByRole("button", { name: "Automation" })).toBeDisabled()
    await act(async () => {
      fireEvent.change(picker.getByRole("searchbox"), {
        target: { value: "Auto" },
      })
    })
    expect(
      picker.getByRole("button", { name: "Analytics", pressed: true }),
    ).toBeVisible()
    await click(picker.getByRole("button", { name: "Cancel" }))
    expect(trigger).toHaveTextContent("Design")
    expect(trigger).not.toHaveTextContent("Analytics")
    await click(trigger)
    await settle()
    const reopened = within(screen.getByRole("dialog"))
    expect(reopened.getByRole("searchbox")).toHaveValue("")
    await click(reopened.getByRole("button", { name: "Analytics" }))
    await click(
      reopened.getByRole("button", { name: "Make Analytics primary" }),
    )
    await click(reopened.getByRole("button", { name: "Apply" }))
    await settle()
    expect(trigger).toHaveTextContent("Analytics, Design")
    expect(
      screen.getByText("Analytics is your primary category."),
    ).toBeVisible()
  } finally {
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})
