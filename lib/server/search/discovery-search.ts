import {
  chatStarters,
  isDiscoveryImagePath,
  isRetiredUseCasePage,
  SHIPYARD_SEARCH_ORIGIN,
} from "@/lib/site-search"
import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"

export type DiscoveryMessage = { role: "user" | "assistant"; content: string }

export const chatRetrieval = {
  retrieval_type: "hybrid",
  keyword_match_mode: "or",
  max_num_results: 8,
  match_threshold: 0.53,
} as const

export function discoveryTextPage(
  chunk: {
    type?: string
    item?: { key?: string; metadata?: Record<string, unknown> }
  } | null,
) {
  const key = chunk?.item?.key
  if (
    !key ||
    chunk.type === "image" ||
    chunk.item?.metadata?.chunk_modality === "image"
  )
    return null
  const url = URL.parse(key)
  if (
    url?.origin !== DEFAULT_APP_BASE_URL ||
    isRetiredUseCasePage(url) ||
    isDiscoveryImagePath(url.pathname)
  )
    return null
  if (/^\/products\/[^/]+\/?$/.test(url.pathname)) {
    url.pathname = url.pathname.replace(/\/$/, "")
    url.hash = ""
    url.search = ""
  }
  return url
}

export function searchDiscoveryIndex(
  messages: DiscoveryMessage[],
  mode: "keyword" | "chat",
  signal: AbortSignal,
) {
  return fetch(`${SHIPYARD_SEARCH_ORIGIN}/search`, {
    method: "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      "cf-ai-search-source": "snippet-search",
    },
    body: JSON.stringify({
      messages,
      stream: false,
      ai_search_options: {
        retrieval:
          mode === "chat"
            ? chatRetrieval
            : {
                retrieval_type: "keyword",
                keyword_match_mode: "and",
                max_num_results: 24,
              },
        cache: {
          enabled:
            mode === "keyword" ||
            (messages.length === 1 &&
              chatStarters.includes(messages[0].content)),
          cache_threshold: "super_strict_match",
        },
        query_rewrite: {
          enabled: mode === "chat" && messages.length > 1,
        },
        reranking: { enabled: mode === "chat" },
      },
    }),
    signal,
  })
}
