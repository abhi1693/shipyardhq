import "@cloudflare/ai-search-snippet/chat"
import type { ChatBubbleSnippet } from "@cloudflare/ai-search-snippet/chat"
import linkify from "linkify-element"
import {
  discoveryResultType,
  isDiscoveryImagePath,
  isRetiredUseCasePage,
} from "@/lib/site-search"
import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"
import { trackDiscovery } from "@/lib/analytics/discoveryEvents"

const chatStarters = [
  "Is Shipyard a good place to launch?",
  "Find alternatives to Product Hunt",
  "What’s included in Shipyard Pro?",
]
function linkChatReplies(messages: Element) {
  const replies = messages.querySelectorAll<HTMLElement>(
    ".chat-message-assistant .chat-message-bubble:not(:has(.chat-streaming)) .chat-message-text",
  )
  if (!replies.length) return
  for (const reply of replies) {
    if (reply.isConnected) {
      linkify(reply, {
        validate: (value, type) =>
          type === "url" && /^https?:\/\//i.test(value),
        ignoreTags: ["code", "pre"],
        target: "_blank",
        rel: "noopener noreferrer",
      })
      for (const link of reply.querySelectorAll("a")) {
        if (
          link.origin === DEFAULT_APP_BASE_URL &&
          isRetiredUseCasePage(new URL(link.href))
        ) {
          link.replaceWith(
            link.textContent === link.href ? "" : (link.textContent ?? ""),
          )
          continue
        }
        if (!isDiscoveryImagePath(link.pathname)) continue
        const before = link.previousSibling
        const embedded = before instanceof Text && before.data.endsWith("!")
        if (embedded) before.deleteData(before.length - 1, 1)
        const parent = link.parentElement
        if (embedded || link.textContent?.trim() === link.href) link.remove()
        else link.replaceWith(link.textContent ?? "")
        if (parent?.matches("p, li") && !parent.textContent?.trim())
          parent.remove()
      }
    }
  }
}

export function setupSiteChat(chat: ChatBubbleSnippet) {
  const shadow = chat.shadowRoot
  if (!shadow) return
  const userMessages = () =>
    chat.getMessages().filter((message) => message.role === "user")
  let lastUserMessage = userMessages().at(-1)?.id
  let suggestedMessage: string | undefined
  const starters = document.createElement("div")
  starters.className = "chat-starters"
  starters.setAttribute("role", "group")
  starters.setAttribute("aria-label", "Suggested questions")
  for (const question of chatStarters) {
    const button = document.createElement("button")
    button.type = "button"
    button.textContent = question
    button.addEventListener("click", () => {
      const messages = starters.closest<HTMLElement>(".chat-messages")
      if (messages) {
        messages.tabIndex = -1
        messages.focus({ preventScroll: true })
      }
      void chat.sendMessage(question)
      suggestedMessage = userMessages().at(-1)?.id
    })
    starters.append(button)
  }
  function updateMessages() {
    const messages = chat.shadowRoot?.querySelector(".chat-messages")
    if (!messages) return
    const turns = userMessages()
    const latest = turns.at(-1)?.id
    if (latest && latest !== lastUserMessage) {
      trackDiscovery({
        name: "ai_chat_message",
        params: {
          input_method: latest === suggestedMessage ? "suggested" : "typed",
          turn_number: turns.length,
        },
      })
    }
    lastUserMessage = latest
    const empty = messages.querySelector(".chat-empty")
    if (empty) {
      if (starters.parentElement !== empty) empty.append(starters)
    } else {
      linkChatReplies(messages)
    }
  }
  const observer = new MutationObserver((records) => {
    if (
      records.some(
        ({ target }) =>
          target instanceof Element &&
          target.matches(".chat-content, .chat-messages"),
      )
    )
      updateMessages()
  })
  function trackChatClick(event: Event) {
    if (
      event instanceof MouseEvent &&
      event.type === "auxclick" &&
      event.button !== 1
    )
      return
    const target = event.target
    if (!(target instanceof Element)) return
    if (
      event.type === "click" &&
      target.closest(".bubble-button") &&
      shadow?.querySelector(".chat-window.expanded")
    ) {
      trackDiscovery({ name: "ai_chat_open" })
      return
    }
    const link = target.closest<HTMLAnchorElement>(
      ".chat-message-assistant a[href]",
    )
    if (link) {
      const type =
        link.origin === DEFAULT_APP_BASE_URL
          ? discoveryResultType(link.pathname)?.type
          : undefined
      trackDiscovery({
        name: "ai_chat_link_click",
        params: { link_type: type ?? "other" },
      })
    }
  }
  shadow.addEventListener("click", trackChatClick)
  shadow.addEventListener("auxclick", trackChatClick)
  chat.translations = {
    chatTitle: "Ask Shipyard",
    openChatAriaLabel: "Ask Shipyard",
    chatEmptyTitle: "What are you looking for?",
  }
  // Keep the snippet's 500px window clear of the fixed header on short screens.
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(`
    .chat-window { max-height: calc(100dvh - var(--chat-bubble-button-bottom) - 4.5rem); }
    .chat-window:not(.expanded), .bubble-button.hidden { visibility: hidden; }
    .chat-empty { height: auto; flex: none; align-items: stretch; margin-block: auto; padding: 4px; text-align: start; }
    .chat-empty-icon, .chat-empty-description { display: none; }
    .chat-empty-title { font-weight: 600; }
    .chat-starters { display: grid; gap: 8px; }
    .chat-starters button {
      min-height: 44px; padding: 9px 12px; border: 1px solid var(--search-snippet-border-color);
      border-radius: 8px; background: var(--search-snippet-surface); color: var(--search-snippet-primary-color);
      font: inherit; line-height: 1.4; text-align: start; cursor: pointer;
    }
    .chat-starters button:hover { background: var(--search-snippet-hover-background); }
    .chat-starters button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    .chat-message-assistant { max-width: 100%; }
    .chat-message-assistant .chat-message-content { min-width: 0; }
    .chat-message-assistant .chat-message-text {
      p + p, li + li { margin-block-start: 8px; }
      ul + p, ol + p { margin-block-start: 12px; }
    }
    .chat-message-assistant:has(ul > li > strong:first-child > a[href*="/products/"]) {
      align-self: stretch;
      .chat-message-avatar { display: none; }
      .chat-message-bubble { padding: 12px 14px; background: var(--search-snippet-background); }
      ul:has(> li > strong:first-child > a[href*="/products/"]) {
        margin: 0;
        padding: 0;
        list-style-type: "";
        > li { padding: 0; color: var(--search-snippet-text-description); line-height: 1.5; }
        > li + li { margin-block-start: 10px; padding-block-start: 10px; border-top: 1px solid var(--search-snippet-border-color); }
        > li > strong:first-child { display: block; margin-block-end: 3px; font-weight: 650; line-height: 1.35; }
        > li > strong > em { margin-inline-start: 4px; color: var(--search-snippet-text-secondary); font-size: 12px; font-style: normal; font-weight: 500; }
      }
    }
    .chat-message-assistant a { color: var(--search-snippet-primary-color); text-decoration: underline; text-underline-offset: 2px; overflow-wrap: anywhere; }
    .chat-message-assistant a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
  `)
  shadow.adoptedStyleSheets = [sheet]
  observer.observe(shadow, { childList: true, subtree: true })
  updateMessages()
  return () => {
    shadow.removeEventListener("click", trackChatClick)
    shadow.removeEventListener("auxclick", trackChatClick)
    observer.disconnect()
    starters.remove()
  }
}
