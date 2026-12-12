"use client"

import { MessageSquare } from "lucide-react"
import { createElement, useCallback, useState } from "react"
import type { ChatBubbleSnippet } from "@cloudflare/ai-search-snippet/chat"
import type { setupSiteChat } from "./site-search-chat"

export function SiteChat() {
  const [setup, setSetup] = useState<typeof setupSiteChat>()
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle")

  const attach = useCallback(
    (element: ChatBubbleSnippet | null) => {
      if (!element || !setup) return
      const cleanup = setup(element)
      const button = element.shadowRoot?.querySelector<HTMLButtonElement>(
        ".bubble-button:not(.hidden)",
      )
      button?.focus({ preventScroll: true })
      button?.click()
      return cleanup
    },
    [setup],
  )

  async function open() {
    if (status === "loading") return
    setStatus("loading")
    try {
      const { setupSiteChat } = await import("./site-search-chat")
      setSetup(() => setupSiteChat)
    } catch {
      setStatus("failed")
    }
  }

  if (setup) {
    return createElement("chat-bubble-snippet", {
      ref: attach,
      "api-url": "/api/discovery",
      "hide-branding": "true",
      theme: "light",
      placeholder: "Ask about products on Shipyard…",
    })
  }

  return (
    <button
      type="button"
      className="site-chat-launch"
      aria-label="Ask Shipyard"
      aria-busy={status === "loading"}
      onClick={open}
    >
      <MessageSquare size={22} aria-hidden />
      {status === "failed" && (
        <span role="status">Chat couldn’t load. Retry</span>
      )}
    </button>
  )
}
