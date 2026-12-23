"use client"

import "./seo-checklist.css"
import { Button } from "@/components/atoms/button"
import { Checkbox } from "@/components/atoms/checkbox"
import { Label } from "@/components/atoms/label"
import { Progress } from "@/components/atoms/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select"
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import {
  categories,
  checks,
  checklistMarkdown,
  type Category,
} from "@/lib/tools/audit-checklist"
import { createChecklistStore } from "@/lib/tools/checklist-storage"
import { ChecklistSkeleton } from "./ChecklistSkeleton"
import { DownloadTextButton } from "./ToolWorkspaceUi"

export function SeoAuditChecklistTool() {
  const [store] = useState(createChecklistStore)
  const progress = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => null,
  )
  const [category, setCategory] = useState<Category | "All">("All")
  const [remaining, setRemaining] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [undo, setUndo] = useState<ReadonlySet<string> | null>(null)
  const filter = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const nextFocus = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (!nextFocus.current) return
    const target = document.getElementById(nextFocus.current) ?? filter.current
    target?.focus()
    nextFocus.current = null
  })
  if (!progress) return <ChecklistSkeleton />
  const { completed, temporary } = progress
  const done = completed.size
  const groups = categories.map((name) => {
    const items = checks.filter((item) => item.category === name)
    return {
      name,
      items,
      done: items.filter((item) => completed.has(item.id)).length,
    }
  })
  const visible = checks.filter(
    (item) =>
      (category === "All" || category === item.category) &&
      (!remaining || !completed.has(item.id)),
  )
  function changeView(value: typeof category, onlyRemaining: boolean) {
    setCategory(value)
    setRemaining(onlyRemaining)
    setConfirm(false)
    if (panel.current && panel.current.getBoundingClientRect().top < 64)
      panel.current.scrollIntoView({ block: "start" })
  }
  function toggle(id: string, checked: boolean) {
    if (remaining && checked) {
      const i = visible.findIndex((item) => item.id === id)
      const next = visible[i + 1] ?? visible[i - 1]
      nextFocus.current = next ? "task-" + next.id : "remaining-only"
    }
    setUndo(null)
    setConfirm(false)
    store.setChecked([id], checked)
  }
  function reset() {
    setUndo(completed)
    store.setChecked(completed, false)
    changeView("All", false)
    nextFocus.current = "undo-checklist"
  }
  return (
    <div className="seo-list" ref={panel}>
      <div className="check-summary">
        <div role="status">
          <strong>
            {done} of {checks.length} complete
          </strong>
          {done === checks.length ? (
            <span>All done</span>
          ) : (
            !temporary && <span>Saved in this browser</span>
          )}
        </div>
        <DownloadTextButton
          label="Export Markdown"
          filename="seo-audit-checklist.md"
          content={checklistMarkdown(completed)}
          mimeType="text/markdown;charset=utf-8"
        />
      </div>
      <Progress
        className="mt-3.5"
        max={checks.length}
        value={done}
        aria-label="Checklist progress"
      />
      {temporary && (
        <p role="alert">
          This browser could not save your changes. Export the checklist before
          leaving.
        </p>
      )}
      {undo && (
        <p role="status">
          Checklist reset.{" "}
          <Button
            type="button"
            variant="link"
            className="px-0"
            id="undo-checklist"
            onClick={() => {
              store.setChecked(undo, true)
              setUndo(null)
              filter.current?.focus()
            }}
          >
            Undo reset
          </Button>
        </p>
      )}
      <div className="check-filter">
        <Select
          value={category}
          onValueChange={(value) =>
            changeView(value as typeof category, remaining)
          }
        >
          <SelectTrigger
            aria-label="Category"
            className="min-h-11 w-48 bg-card"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All categories</SelectItem>
            {groups.map((group) => (
              <SelectItem key={group.name} value={group.name}>
                {group.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Label className="text-base font-normal">
          <Checkbox
            ref={filter}
            id="remaining-only"
            checked={remaining}
            onCheckedChange={(checked) =>
              changeView(category, checked === true)
            }
          />
          Remaining only
        </Label>
      </div>
      {!visible.length && (
        <p role="status">
          {category === "All"
            ? "All checks complete."
            : category + " complete."}{" "}
          <Button
            type="button"
            variant="link"
            className="px-0"
            onClick={() => {
              changeView("All", false)
              filter.current?.focus()
            }}
          >
            Show all checks
          </Button>
        </p>
      )}
      {groups.map((group) => {
        const items = visible.filter((item) => item.category === group.name)
        if (!items.length) return null
        return (
          <section key={group.name} aria-labelledby={"checks-" + group.name}>
            <h3 id={"checks-" + group.name}>
              {group.name}
              <span>
                {group.done}/{group.items.length}
              </span>
            </h3>
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <Label className="text-base font-normal">
                    <Checkbox
                      id={"task-" + item.id}

                      checked={completed.has(item.id)}
                      onCheckedChange={(checked) =>
                        toggle(item.id, checked === true)
                      }
                    />
                    <span>{item.label}</span>
                  </Label>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      <div className="check-reset">
        {confirm ? (
          <>
            <span>
              Clear all {done} completed checks, including those hidden by
              filters?
            </span>
            <Button
              type="button"
              variant="link"
              className="px-0"
              id="cancel-reset"
              onClick={() => {
                setConfirm(false)
                nextFocus.current = "reset-checklist"
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="link"
              className="px-0"
              onClick={reset}
            >
              Clear all checks
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="link"
            className="px-0"
            id="reset-checklist"
            disabled={!done}
            onClick={() => {
              nextFocus.current = "cancel-reset"
              setConfirm(true)
            }}
          >
            Reset checklist
          </Button>
        )}
      </div>
    </div>
  )
}
