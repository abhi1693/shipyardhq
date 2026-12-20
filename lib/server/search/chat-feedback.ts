import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"
import { BROWSE_PATH, MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import type { DiscoveryMessage } from "./discovery-search"

export const CHAT_SCOPE_REPLY = `I can help you [find tools](${DEFAULT_APP_BASE_URL}${BROWSE_PATH}) or [list your product on Shipyard](${DEFAULT_APP_BASE_URL}${MEMBER_PRODUCTS_ADD_PATH}).`
const promptBlocked =
  "That message was blocked. Try rephrasing your question about Shipyard or a product."
const responseBlocked =
  "That answer was blocked. Try asking about a specific detail on the product’s Shipyard listing."
export const CHAT_UNAVAILABLE =
  "I couldn’t complete that request. Try rephrasing it or ask again in a moment."

const guestLimitNotice = "You’ve used your 3 guest prompts for this hour."

export function guestChatLimitReply(retryAfter: number) {
  const minutes = Math.ceil(retryAfter / 60)
  return `${guestLimitNotice} [Create a free account](/register) or [sign in](/login) to keep chatting now.\n\nYour next guest prompt is available in about ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`
}

const feedback = new Set([
  CHAT_SCOPE_REPLY,
  promptBlocked,
  responseBlocked,
  CHAT_UNAVAILABLE,
])

export function gatewayBlockReply(body: unknown) {
  if (!body || typeof body !== "object") return
  const errors =
    "errors" in body && Array.isArray(body.errors) ? body.errors : []
  const candidates = "error" in body ? [body.error, ...errors] : errors
  for (const error of candidates) {
    if (!error || typeof error !== "object" || !("code" in error)) continue
    switch (String(error.code)) {
      case "guardrails_prompt_blocked":
      case "2016":
        return promptBlocked
      case "guardrails_response_blocked":
      case "2017":
        return responseBlocked
    }
  }
}

export function completedChatHistory(messages: DiscoveryMessage[]) {
  // The snippet stores transport errors as assistant messages. Retrying must not send the failed turn to query rewriting.
  let skipTurn = false
  return messages.filter((message, index) => {
    if (message.role === "user") {
      const reply = messages[index + 1]
      skipTurn =
        reply?.role === "assistant" &&
        (feedback.has(reply.content.trim()) ||
          reply.content.startsWith(guestLimitNotice) ||
          /^Error: (?:HTTP error! status: \d{3}|Failed to fetch|Load failed|NetworkError\b)/i.test(
            reply.content,
          ))
    }
    return !skipTurn
  })
}
