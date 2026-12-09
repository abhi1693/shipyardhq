import {
  isDiscoveryImagePath,
  isRetiredUseCasePage,
  SHIPYARD_SEARCH_ORIGIN,
} from "@/lib/site-search"
import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"

export type DiscoveryMessage = { role: "user" | "assistant"; content: string }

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
  maxResults: number,
  signal: AbortSignal,
  retrieval: "keyword" | { minimumSimilarity: number },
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
        retrieval: {
          metadata_only: retrieval !== "keyword",
          max_num_results: maxResults,
          ...(retrieval === "keyword"
            ? { retrieval_type: "keyword", keyword_match_mode: "and" }
            : {
                retrieval_type: "vector",
                match_threshold: retrieval.minimumSimilarity,
              }),
        },
        query_rewrite: {
          enabled: retrieval !== "keyword" && messages.length > 1,
        },
        reranking: { enabled: false },
      },
    }),
    signal,
  })
}
