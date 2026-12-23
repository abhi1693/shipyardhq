import { checks } from "./audit-checklist"

const legacyKey = "shipyard:seo-audit-checklist:v1"
const prefix = "shipyard:seo-audit-checklist:v2:check:"
type Progress = { completed: ReadonlySet<string>; temporary: boolean }

function legacyIds(raw: string | null): unknown[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]")
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

// Each check overrides its original value independently. Changes in another
// tab cannot replace the entire list, and old progress needs no bulk rewrite.
export function createChecklistStore() {
  let current: Progress | null = null
  const listeners = new Set<() => void>()
  function publish(completed: ReadonlySet<string>, temporary = false) {
    current = { completed, temporary }
    listeners.forEach((notify) => notify())
  }
  function load() {
    if (current?.temporary) return
    const completed = new Set<string>()
    try {
      const legacy = legacyIds(localStorage.getItem(legacyKey))
      for (const item of checks) {
        const saved = localStorage.getItem(prefix + item.id)
        if (saved === "1" || (saved === null && legacy.includes(item.legacy)))
          completed.add(item.id)
      }
      publish(completed)
    } catch {
      publish(current?.completed ?? completed, true)
    }
  }
  function onStorage(event: StorageEvent) {
    if (!event.key || event.key === legacyKey || event.key.startsWith(prefix))
      load()
  }
  function subscribe(notify: () => void) {
    listeners.add(notify)
    window.addEventListener("storage", onStorage)
    window.addEventListener("pageshow", load)
    load()
    return () => {
      listeners.delete(notify)
      window.removeEventListener("storage", onStorage)
      window.removeEventListener("pageshow", load)
    }
  }
  function setChecked(ids: Iterable<string>, checked: boolean) {
    if (!current) return
    const next = new Set(current.completed)
    let temporary = current.temporary
    for (const id of ids) {
      if (checked) next.add(id)
      else next.delete(id)
      if (!temporary) {
        try {
          localStorage.setItem(prefix + id, checked ? "1" : "0")
        } catch {
          temporary = true
        }
      }
    }
    publish(next, temporary)
  }
  return { getSnapshot: () => current, subscribe, setChecked }
}
