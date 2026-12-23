"use client"

import { SearchStartup, SearchResultsSkeleton } from "./SiteSearchLoading"
import { Button } from "@/components/atoms/button"
import { TopLayerDialog } from "@/components/atoms/top-layer-dialog"
import {
  createElement,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { Search } from "lucide-react"
import { useSelectedLayoutSegments } from "next/navigation"
import { SiteChat } from "./SiteChat"
import type { SearchModalSnippet } from "@cloudflare/ai-search-snippet/search"
import {
  discoveryResultType,
  SEARCH_PREVIEW_LIMIT,
  SEARCH_RESULT_GROUP,
  SPONSORED_SEARCH_GROUP,
} from "@/lib/site-search"
import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"
import { measurePlacement } from "@/lib/commerce/impressions"
import { trackDiscovery } from "@/lib/analytics/discoveryEvents"

const searchId = "shipyard-search"
// The search snippet stores recently opened results separately from favorites.
const recentResultsKey = "search-snippet:recent-results"
const dialogCommand = {
  commandfor: "site-search-dialog",
  command: "show-modal",
}

function pruneSavedPages() {
  let changed = false
  for (const key of [recentResultsKey, "search-snippet:favorite-results"]) {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) continue
      const rows: unknown = JSON.parse(raw)
      if (!Array.isArray(rows)) continue
      const allowed = rows.filter((row) => {
        const url =
          typeof row?.url === "string" &&
          URL.parse(row.url, DEFAULT_APP_BASE_URL)
        if (!url || url.origin !== DEFAULT_APP_BASE_URL) return false
        return Boolean(discoveryResultType(url.pathname))
      })
      if (allowed.length !== rows.length) {
        localStorage.setItem(key, JSON.stringify(allowed))
        changed = true
      }
    } catch {
      // Private browsing can disable storage.
    }
  }
  return changed
}

// The keyboard modifier is fixed for the lifetime of this page.
const subscribeToPlatform = () => () => {}
const searchShortcut = () =>
  /Mac|iPhone|iPad|iPod/.test(navigator.platform) ? "⌘ K" : "Ctrl K"

export function SiteSearchButton() {
  const shortcut = useSyncExternalStore(
    subscribeToPlatform,
    searchShortcut,
    () => "Ctrl K",
  )
  return (
    <Button
      variant="ghost"
      size={null}
      type="button"
      className="site-search-button"
      aria-label="Search products"
      title={`Search (${shortcut})`}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      {...dialogCommand}
      onClick={(event) => {
        event.preventDefault()
        document
          .querySelector<HTMLDialogElement>("#site-search-dialog")
          ?.showModal()
      }}
    >
      <Search size={16} aria-hidden="true" />
      <span>
        Search<span className="search-scope"> products</span>
      </span>
      <kbd aria-hidden="true">{shortcut}</kbd>
    </Button>
  )
}

export function SiteSearchWidgets() {
  const segments = useSelectedLayoutSegments()
  if (segments.includes("(account-access)") || segments.includes("(member)"))
    return null
  return <DiscoveryWidgets />
}

function DiscoveryWidgets() {
  const [phase, setPhase] = useState<"idle" | "loading" | "failed" | "results">(
    "idle",
  )
  const retry = useRef<() => void>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const modalRef = useRef<SearchModalSnippet>(null)

  useEffect(() => {
    const dialog = dialogRef.current!
    const modal = modalRef.current!
    const resultStyles = document.createElement("style")
    resultStyles.textContent = `
      .modal-loading:has(slot) { align-items: stretch; padding: 18px; }
      @media (prefers-reduced-motion: reduce) {
        .modal-container, .modal-backdrop, .modal-loading-indicator .loading { transition: none; animation: none; }
      }
      .modal-favorite-button, .modal-favorite-button svg, #modal-favorite-results-title svg { display: none; }
      a.modal-result-item { padding-right: var(--search-snippet-spacing-md); transition-property: background-color, border-color; }
      a.modal-result-item.active { background: transparent; border-color: transparent; }
      a.modal-result-item:hover { background: var(--search-snippet-hover-background); border-color: var(--search-snippet-border-color); }
      a.modal-result-item.active:not(:hover) .modal-result-title { text-decoration: underline; text-underline-offset: .18em; }
      [data-sponsored] .result-group-header { color: #69456f; }
      [data-sponsored] a.modal-result-item { background: #f8f3fa; border-color: #e4d5e7; }
      [data-sponsored] a.modal-result-item:hover { border-color: #b798bf; }
      [aria-labelledby="modal-favorite-results-title"] .modal-favorite-button {
        display: flex; position: static; transform: none; align-self: center;
        width: auto; border-radius: 6px; font: inherit; font-size: var(--search-snippet-font-size-sm);
      }
      [aria-labelledby="modal-favorite-results-title"] .modal-favorite-button::after { content: "Remove"; }
    `
    const browse = document.createElement("a")
    browse.part.add("browse-products")
    browse.textContent = "Browse products"
    const recentHeader = document.createElement("div")
    recentHeader.part.add("recent-header")
    const clearRecent = document.createElement("button")
    clearRecent.type = "button"
    clearRecent.part.add("clear-recent")
    clearRecent.textContent = "Clear"
    clearRecent.setAttribute("aria-label", "Clear recent searches")

    function refreshSavedResults() {
      const input = modal.shadowRoot?.querySelector("input")
      if (input && !input.value.trim()) {
        input.dispatchEvent(
          new Event("input", { bubbles: true, composed: true }),
        )
      }
    }
    clearRecent.onclick = () => {
      localStorage.removeItem(recentResultsKey)
      refreshSavedResults()
      modal.shadowRoot?.querySelector("input")?.focus()
    }
    function updateRecentAction() {
      const shadow = modal.shadowRoot
      const heading = shadow?.getElementById("modal-recent-results-title")
      if (!heading || heading.parentElement === recentHeader) return
      heading.replaceWith(recentHeader)
      recentHeader.replaceChildren(heading, clearRecent)
    }
    function onStorage(event: StorageEvent) {
      if (event.key === recentResultsKey || event.key === null)
        refreshSavedResults()
    }
    function updateBrowseLink() {
      const shadow = modal.shadowRoot
      const query = shadow?.querySelector("input")?.value.trim()
      clearRecent.hidden = Boolean(query)
      if (!query) {
        browse.remove()
        updateRecentAction()
        return
      }
      browse.href = `/browse?${new URLSearchParams({ q: query })}`
      if (!browse.isConnected)
        shadow?.querySelector(".modal-footer-hints")?.after(browse)
    }
    const onOpen = () => {
      if (!dialog.open) dialog.showModal()
      if (pruneSavedPages()) refreshSavedResults()
      updateBrowseLink()
      trackDiscovery({ name: "ai_search_open" })
    }
    const onClose = () => dialog.close()
    function clearResultSelection() {
      // The pinned snippet exposes no public reset. Its cursor drives both Enter and aria-activedescendant.
      const selection = modal as unknown as {
        activeIndex: number
        updateActiveResult(): void
      }
      selection.activeIndex = -1
      selection.updateActiveResult()
    }
    function clearHoveredResult(event: MouseEvent) {
      const row =
        event.target instanceof Element &&
        event.target.closest("a.modal-result-item.active")
      if (
        row &&
        !(
          event.relatedTarget instanceof Node &&
          row.contains(event.relatedTarget)
        )
      )
        clearResultSelection()
    }
    function trackResultClick(event: MouseEvent) {
      if (event.type === "auxclick" && event.button !== 1) return
      const row = event
        .composedPath()
        .find(
          (node): node is HTMLAnchorElement =>
            node instanceof HTMLAnchorElement &&
            node.matches("a.modal-result-item"),
        )
      if (!row) return
      const type = discoveryResultType(row.pathname)
      if (!type) return
      trackDiscovery({
        name: "ai_search_result_click",
        params: {
          result_type: type.type,
          result_position: Number(row.dataset.index) + 1,
          placement: row.closest(".modal-initial-section")
            ? "saved"
            : row.closest("[data-sponsored]")
              ? "sponsored"
              : "organic",
        },
      })
    }
    let measuredRow: HTMLAnchorElement | null = null
    let stopMeasuring: (() => void) | undefined
    function observeResult(row: HTMLAnchorElement | null) {
      if (row === measuredRow) return
      stopMeasuring?.()
      measuredRow = row
      if (!row) return
      const metadata = modal.getResults?.()[0]?.metadata
      const id = metadata?.placementId,
        token = metadata?.placementToken
      if (typeof id === "string" && typeof token === "string")
        stopMeasuring = measurePlacement(row, { id, token })
    }
    const resultsObserver = new MutationObserver(() => {
      clearResultSelection()
      const list = modal.shadowRoot?.getElementById("modal-results-list")
      // Use the widget's empty loading area only on the first query. During
      // refinements the existing, still usable results stay in place.
      const pending = list?.querySelector(".modal-loading")
      if (pending && dialog.open) {
        const slot = document.createElement("slot")
        slot.name = "pending-results"
        pending.replaceChildren(slot)
        setPhase("results")
      } else {
        setPhase((current) => (current === "results" ? "idle" : current))
      }
      const group = list?.querySelector(".result-group")
      const sponsored =
        group?.querySelector(".result-group-header")?.textContent ===
        SPONSORED_SEARCH_GROUP
      group?.toggleAttribute("data-sponsored", sponsored)
      observeResult(
        sponsored && dialog.open
          ? (group?.querySelector<HTMLAnchorElement>("a.modal-result-item") ??
              null)
          : null,
      )
      if (
        dialog.open &&
        list &&
        (group || list.querySelector(".modal-empty-title"))
      )
        trackDiscovery({
          name: "ai_search_results",
          params: {
            visible_results: list.querySelectorAll("a.modal-result-item")
              .length,
          },
        })
    })
    let generation = 0
    async function syncDialog() {
      const request = ++generation
      if (!dialog.open) {
        observeResult(null)
        setPhase("idle")
        modal.close?.()
        return
      }
      if (!customElements.get("search-modal-snippet")) {
        setPhase("loading")
        try {
          await import("@cloudflare/ai-search-snippet/search")
        } catch {
          if (dialog.open && request === generation) setPhase("failed")
          return
        }
      }
      if (dialog.open && request === generation) {
        setPhase("idle")
        if (!resultStyles.isConnected) modal.shadowRoot?.append(resultStyles)
        const list = modal.shadowRoot?.getElementById("modal-results-list")
        if (list) {
          resultsObserver.observe(list, { childList: true })
          list.addEventListener("mouseout", clearHoveredResult)
        }
        modal.open()
      }
    }
    // After the first open, the registered widget handles its own shortcut.
    function loadOnShortcut(event: KeyboardEvent) {
      if (
        !customElements.get("search-modal-snippet") &&
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault()
        dialog.showModal()
      }
    }
    modal.addEventListener("open", onOpen)
    modal.addEventListener("close", onClose)
    modal.addEventListener("input", updateBrowseLink)
    modal.addEventListener("input", clearResultSelection)
    modal.addEventListener("click", updateRecentAction)
    modal.addEventListener("click", trackResultClick, true)
    modal.addEventListener("auxclick", trackResultClick, true)
    window.addEventListener("storage", onStorage)
    document.addEventListener("keydown", loadOnShortcut)
    retry.current = syncDialog
    dialog.addEventListener("toggle", syncDialog)
    if (dialog.open) void syncDialog()
    return () => {
      generation++
      retry.current = null
      dialog.removeEventListener("toggle", syncDialog)
      modal.removeEventListener("open", onOpen)
      modal.removeEventListener("close", onClose)
      modal.removeEventListener("input", updateBrowseLink)
      modal.removeEventListener("input", clearResultSelection)
      modal.removeEventListener("click", updateRecentAction)
      modal.removeEventListener("click", trackResultClick, true)
      modal.removeEventListener("auxclick", trackResultClick, true)
      window.removeEventListener("storage", onStorage)
      observeResult(null)
      resultsObserver.disconnect()
      modal.shadowRoot
        ?.getElementById("modal-results-list")
        ?.removeEventListener("mouseout", clearHoveredResult)
      resultStyles.remove()
      browse.remove()
      clearRecent.remove()
      recentHeader.replaceWith(...recentHeader.children)
      document.removeEventListener("keydown", loadOnShortcut)
    }
  }, [])

  return (
    <>
      <TopLayerDialog
        id="site-search-dialog"
        ref={dialogRef}
        aria-label="Search Shipyard"
        className="site-search-dialog"
        onCancel={(event) => {
          if (modalRef.current?.isModalOpen?.()) {
            event.preventDefault()
            modalRef.current.close()
          }
        }}
      >
        {createElement(
          "search-modal-snippet",
          {
            ref: modalRef,
            id: searchId,
            "api-url": "/api/discovery",
            "hide-branding": "true",
            theme: "light",
            shortcut: "k",
            placeholder: "Search Shipyard…",
            "max-render-results": String(SEARCH_PREVIEW_LIMIT),
            "group-by": SEARCH_RESULT_GROUP,
            "hide-thumbnails": "true",
            translations: JSON.stringify({
              emptyStateTitle: "Search Shipyard",
              modalEmptyStateDescription:
                "Find makers by name, products by name or #tag, categories, and alternatives.",
              searchButtonLabel: "Search Shipyard",
              groupOther: "More results",
            }),
          },
          phase === "results" && <SearchResultsSkeleton />,
        )}
        {(phase === "loading" || phase === "failed") && (
          <SearchStartup
            failed={phase === "failed"}
            close={() => dialogRef.current?.close()}
            retry={() => retry.current?.()}
          />
        )}
      </TopLayerDialog>
      <SiteChat />
    </>
  )
}
