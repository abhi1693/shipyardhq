"use client"

import { ChevronDown, Search, X } from "lucide-react"
import Link from "next/link"
import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import type { FreeToolDefinition, FreeToolIconName } from "@/lib/tools/types"
import { ToolCard } from "./ToolCard"
import { ToolIcon } from "./ToolIcon"

type DirectoryGroup = {
  id: string
  title: string
  icon: FreeToolIconName
  tools: Pick<FreeToolDefinition, "slug" | "name" | "icon" | "description">[]
}

export function ToolDirectory({
  groups,
  promotion,
}: {
  groups: DirectoryGroup[]
  promotion: ReactNode
}) {
  const [query, setQuery] = useState("")
  const [expanded, setExpanded] = useState(false)
  const catalog = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const results = terms.length
    ? groups.map((group) => ({
        ...group,
        tools: group.tools.filter((tool) => {
          const text = [group.title, tool.name, tool.slug, tool.description]
            .join(" ")
            .toLowerCase()
          return terms.every((term) => text.includes(term))
        }),
      }))
    : groups
  const count = results.reduce((n, group) => n + group.tools.length, 0)

  // Ad-bearing tool pages may force a new document on Back.
  useLayoutEffect(() => {
    const saved = history.state?.toolDirectory
    if (saved?.href !== location.href) return
    const frame = requestAnimationFrame(() => {
      setQuery(saved.query)
      window.scrollTo(0, saved.y)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  function updateQuery(value: string) {
    // Back may restore the React tree before reloading the full document.
    if (history.state?.toolDirectory) {
      const state = { ...history.state }
      delete state.toolDirectory
      history.replaceState(state, "")
    }
    setQuery(value)
    setExpanded(false)
    const root = catalog.current
    if (root && root.getBoundingClientRect().top < 64) root.scrollIntoView()
  }

  function clear() {
    updateQuery("")
    search.current?.focus()
  }

  return (
    <div
      className="tools-catalog"
      id="tools-tasks"
      ref={catalog}
      onClickCapture={(event) => {
        if (
          event.button ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          event.shiftKey ||
          !(event.target instanceof Element) ||
          !event.target.closest(".tool-card")
        )
          return
        history.replaceState(
          {
            ...history.state,
            toolDirectory: { query, y: window.scrollY, href: location.href },
          },
          "",
        )
      }}
    >
      <div className="tools-sidebar">
        <div className="tools-controls">
          <div className="tools-search" role="search" aria-label="Free tools">
            <Search size={17} aria-hidden />
            <input
              ref={search}
              type="search"
              autoComplete="off"
              maxLength={120}
              placeholder="Search tools"
              aria-label="Search tools"
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") clear()
              }}
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={clear}>
                <X size={16} aria-hidden />
              </button>
            )}
          </div>
          <button
            type="button"
            ref={toggle}
            className="tools-toggle"
            disabled={!count}
            aria-expanded={expanded}
            aria-controls="tool-navigation"
            onClick={() => setExpanded(!expanded)}
          >
            Tasks <ChevronDown size={16} aria-hidden />
          </button>
        </div>
        <nav
          id="tool-navigation"
          hidden={!count}
          className="tools-task-nav"
          aria-label="Tools by task"
          data-expanded={expanded}
          onKeyDown={(event) => {
            if (expanded && event.key === "Escape") {
              setExpanded(false)
              toggle.current?.focus()
            }
          }}
        >
          <h2>Browse by task</h2>
          <ul>
            {results.map(
              (group) =>
                group.tools.length > 0 && (
                  <li key={group.id}>
                    <Link
                      prefetch={false}
                      href={`#tools-${group.id}`}
                      onClick={() => setExpanded(false)}
                    >
                      <ToolIcon name={group.icon} />
                      <span>{group.title}</span>
                      <span className="tools-count">{group.tools.length}</span>
                    </Link>
                  </li>
                ),
            )}
          </ul>
        </nav>
      </div>
      <div className="tools-groups">
        <p className="tools-status" role="status">
          {terms.length > 0 &&
            (count
              ? `${count} ${count === 1 ? "tool" : "tools"} found`
              : "No tools found. Try a different name or task.")}
        </p>
        {results.map((group) => (
          <section
            key={group.id}
            aria-labelledby={`tools-${group.id}`}
            hidden={!group.tools.length}
          >
            <h2 id={`tools-${group.id}`} tabIndex={-1}>
              {group.title}
            </h2>
            <ul className="tools-cards">
              {group.tools.map((tool) => (
                <li key={tool.slug}>
                  <ToolCard tool={tool} />
                </li>
              ))}
              {group.id === "audit" && promotion}
            </ul>
            <Link
              prefetch={false}
              href="#tools-tasks"
              className="tools-return tools-text-link"
              onClick={() => setExpanded(true)}
            >
              Back to tasks
            </Link>
          </section>
        ))}
        {count === 0 && (
          <button
            type="button"
            onClick={clear}
            className="tools-reset tools-text-link"
          >
            Show all tools
          </button>
        )}
      </div>
    </div>
  )
}
