import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, screen } from "@testing-library/dom"
import { FormProvider, useForm } from "react-hook-form"
import { expect, it, vi } from "vitest"
import { DescriptionSuggestion } from "@/components/molecules/DescriptionSuggestion"

function Editor() {
  const form = useForm({
    defaultValues: {
      websiteUrl: "https://example.com",
      description: "Original copy",
    },
  })
  return (
    <FormProvider {...form}>
      <textarea aria-label="Current copy" {...form.register("description")} />
      <DescriptionSuggestion disabled={false} />
    </FormProvider>
  )
}

it("preserves the maker's copy on a failed request and requires approval before replacement", async () => {
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockImplementation(async () =>
        Response.json({
          suggestion: {
            description: "Revised **copy**\n\n### Booking a lesson",
          },
        }),
      ),
  )
  try {
    await act(async () => root.render(<Editor />))
    const current = screen.getByLabelText("Current copy") as HTMLTextAreaElement
    const click = async (label: string) => {
      await act(async () => {
        fireEvent.click(screen.getByText(label))
      })
    }
    expect(screen.getAllByRole("textbox")).toHaveLength(1)
    await click("Improve with AI")
    expect(screen.getByRole("alert").textContent).toContain("unchanged")
    expect(current.value).toBe("Original copy")
    expect(
      JSON.parse(vi.mocked(fetch).mock.calls[0][1]?.body as string)
        .descriptionGuidance,
    ).toBe("Original copy")
    await click("Improve with AI")
    expect(current.value).toBe("Original copy")
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe(
      "Booking a lesson",
    )
    act(() => {
      fireEvent.change(current, { target: { value: "New edits" } })
    })
    await click("Use suggestion")
    expect(current.value).toBe("New edits")
    await click("Improve with AI")
    await click("Use suggestion")
    expect(current.value).toBe("Revised **copy**\n\n### Booking a lesson")
  } finally {
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})

it("collects missing details and previews the result before replacing the draft", async () => {
  const node = document.createElement("div")
  document.body.append(node)
  const root = createRoot(node)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const request = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ suggestion: {} }))
    .mockResolvedValueOnce(
      Response.json({ suggestion: { description: "A new draft." } }),
    )
  vi.stubGlobal("fetch", request)
  const click = async (label: string) => {
    await act(async () => {
      fireEvent.click(screen.getByText(label))
    })
  }
  try {
    await act(async () => root.render(<Editor />))
    await click("Improve with AI")
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(
      screen.getByText("Draft description").closest("button")?.disabled,
    ).toBe(true)
    const workflow = "A tutor opens a slot and students get a text."
    act(() => {
      fireEvent.change(screen.getByLabelText("How does someone use it?"), {
        target: { value: workflow },
      })
    })
    await click("Draft description")
    expect(JSON.parse(request.mock.calls[1][1].body).makerAnswers).toEqual({
      workflow,
    })
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(
      (screen.getByLabelText("Current copy") as HTMLTextAreaElement).value,
    ).toBe("Original copy")
    await click("Use suggestion")
    expect(
      (screen.getByLabelText("Current copy") as HTMLTextAreaElement).value,
    ).toBe("A new draft.")
  } finally {
    act(() => root.unmount())
    node.remove()
    vi.unstubAllGlobals()
  }
})
