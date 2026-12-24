import { fireEvent, within } from "@testing-library/dom"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, it, vi } from "vitest"

import { ScreenshotAltTextGeneratorTool } from "@/components/organisms/tools/ScreenshotAltTextGeneratorTool"

it("warns about repeated description fields without changing the generated alt text", async () => {
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)

  try {
    await act(async () => root.render(<ScreenshotAltTextGeneratorTool />))
    await act(async () =>
      fireEvent.change(container.querySelector("#alt-subject")!, {
        target: { value: "Dashboard" },
      }),
    )
    await act(async () =>
      fireEvent.change(container.querySelector("#alt-detail")!, {
        target: { value: " dashboard. " },
      }),
    )

    expect(within(container).getByRole("status")).toHaveTextContent(
      "Review repeated information",
    )
    expect(container).toHaveTextContent("Screenshot of Dashboard, dashboard.")
    expect(container).toHaveTextContent(
      "The same phrase appears in more than one field.",
    )

    await act(async () =>
      fireEvent.change(container.querySelector("#alt-detail")!, {
        target: { value: "showing a weekly chart" },
      }),
    )
    expect(within(container).getByRole("status")).toHaveTextContent(
      "Concise description",
    )
    expect(container).not.toHaveTextContent(
      "The same phrase appears in more than one field.",
    )

    await act(async () =>
      fireEvent.click(container.querySelector("#alt-decorative")!),
    )
    expect(within(container).getByRole("status")).toHaveTextContent(
      "Empty alt is correct",
    )
    expect(container).toHaveTextContent('alt=""')
  } finally {
    await act(async () => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  }
})
