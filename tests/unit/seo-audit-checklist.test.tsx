import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, it, vi } from "vitest"
import { SeoAuditChecklistTool } from "@/components/organisms/tools/SeoAuditChecklistTool"
import { checks, checklistMarkdown } from "@/lib/tools/audit-checklist"
import { createChecklistStore } from "@/lib/tools/checklist-storage"

it("keeps a completed row visible and lets the label toggle it back", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const el = document.createElement("div")
  const root = createRoot(el)
  try {
    act(() => root.render(<SeoAuditChecklistTool />))
    expect(el.querySelectorAll("li [data-slot=checkbox]")).toHaveLength(50)
    const label = el.querySelector("li label")!
    expect(el.querySelector("[data-slot=select-trigger]")).not.toBeNull()
    expect(el.querySelector("#remaining-only")?.getAttribute("data-slot")).toBe(
      "checkbox",
    )
    const box = label.querySelector<HTMLButtonElement>("[role=checkbox]")!
    act(() => label.querySelector("span")!.click())
    expect(box.getAttribute("aria-checked")).toBe("true")
    expect(el.contains(box)).toBe(true)
    expect(el.querySelector("progress")?.value).toBe(1)
    act(() => box.click())
    expect(box.getAttribute("aria-checked")).toBe("false")
  } finally {
    act(() => root.unmount())
    localStorage.clear()
    vi.unstubAllGlobals()
  }
})
it("counts known legacy checks once and remembers unchecked overrides", () => {
  const store = createChecklistStore()
  localStorage.setItem(
    "shipyard:seo-audit-checklist:v1",
    JSON.stringify(["unknown", "on-page-1", "on-page-1"]),
  )
  const stop = store.subscribe(() => {})
  try {
    expect(store.getSnapshot()?.completed).toEqual(new Set(["title"]))
    store.setChecked(["title"], false)
    window.dispatchEvent(new Event("pageshow"))
    expect(store.getSnapshot()?.completed.size).toBe(0)
  } finally {
    stop()
    localStorage.clear()
  }
})
it("exports every check once with its completion state", () => {
  expect(new Set(checks.map((c) => c.id)).size).toBe(50)
  expect(new Set(checks.map((c) => c.legacy)).size).toBe(50)
  const md = checklistMarkdown(new Set(["title"]))
  expect(md.match(/^- \[x\]/gm)).toHaveLength(1)
  expect(md.match(/^- \[ \]/gm)).toHaveLength(49)
})
