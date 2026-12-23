import { act, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"

import { LocalSourceTool } from "@/components/organisms/tools/LocalSourceTool"
import { ProductDescriptionSeoGraderTool } from "@/components/organisms/tools/ProductDescriptionSeoGraderTool"
import { KeywordDensityTool } from "@/components/organisms/tools/TextAnalysisTools"

function mount(element: ReactNode) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  act(() => root.render(element))
  return {
    host,
    view: within(host),
    unmount() {
      act(() => root.unmount())
      host.remove()
      vi.unstubAllGlobals()
    },
  }
}

it("keeps source-tool submit focus and announces the completed result", async () => {
  const screen = mount(<LocalSourceTool slug="keyword-list-cleaner" />)
  try {
    act(() =>
      fireEvent.change(screen.view.getByLabelText("Keywords, one per line"), {
        target: { value: "Launch app\nlaunch  app" },
      }),
    )
    const submit = screen.view.getByRole("button", { name: "Get result" })
    submit.focus()
    await act(async () => fireEvent.submit(submit.closest("form")!))

    expect(document.activeElement).toBe(submit)
    expect(screen.view.getByRole("status")).toHaveTextContent(
      "Unique keywords ready",
    )
    expect(
      screen.view.getByRole("region", { name: "Unique keywords" }),
    ).toHaveTextContent("Launch app")
  } finally {
    screen.unmount()
  }
})

it("requires the grader inputs and does not infer an audience or proof from a time phrase", () => {
  const screen = mount(<ProductDescriptionSeoGraderTool />)
  try {
    act(() =>
      fireEvent.change(screen.view.getByLabelText(/Product description/), {
        target: { value: "The product runs for 2 minutes. It shows a page." },
      }),
    )
    const download = screen.view.getByRole("button", {
      name: "Download report",
    })
    expect(download).toBeDisabled()
    expect(
      screen.view.queryByRole("region", { name: "SEO writing checklist" }),
    ).toBeNull()

    const focus = screen.view.getByLabelText(/Focus phrase/)
    expect(focus).toBeRequired()
    act(() => fireEvent.change(focus, { target: { value: "product" } }))
    act(() =>
      fireEvent.change(screen.view.getByLabelText(/Target audience/), {
        target: { value: "founders" },
      }),
    )
    expect(download).toBeEnabled()
    const audience =
      screen.view.getByText("Audience clarity").parentElement?.parentElement
    const detail =
      screen.view.getByText("Concrete detail").parentElement?.parentElement
    expect(audience).toHaveTextContent("0/10")
    expect(detail).toHaveTextContent("0/5")

    act(() =>
      fireEvent.change(screen.view.getByLabelText(/Supporting detail/), {
        target: { value: "2 minutes" },
      }),
    )
    expect(detail).toHaveTextContent("5/5")
    expect(detail).toHaveTextContent("Verify the claim before publishing")
  } finally {
    screen.unmount()
  }
})

it("does not call an empty filtered density table safe", () => {
  const screen = mount(<KeywordDensityTool />)
  try {
    act(() =>
      fireEvent.change(screen.view.getByLabelText("Page copy"), {
        target: { value: "the the the the the the the the the the" },
      }),
    )
    const summary = screen.view.getByRole("region", { name: "Content summary" })
    expect(screen.view.getByText("No terms in this view")).toBeInTheDocument()
    expect(screen.view.queryByText("No obvious stuffing")).toBeNull()
    expect(summary).toHaveTextContent("Top density—")
    expect(
      screen.view.getByRole("region", { name: "Frequent terms and phrases" }),
    ).toHaveTextContent("Turn off Hide common stop words")
  } finally {
    screen.unmount()
  }
})
