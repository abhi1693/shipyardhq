import type { DiscoveryResultType } from "@/lib/site-search"

export const DISCOVERY_USAGE_EVENT = "shipyard:discovery-usage"

export type DiscoveryUsage =
  | { name: "ai_search_open" | "ai_chat_open" }
  | { name: "ai_search_results"; params: { visible_results: number } }
  | {
      name: "ai_search_result_click"
      params: {
        result_type: DiscoveryResultType
        result_position: number
        placement: "sponsored" | "organic" | "saved"
      }
    }
  | {
      name: "ai_chat_message"
      params: { input_method: "typed" | "suggested"; turn_number: number }
    }
  | {
      name: "ai_chat_link_click"
      params: { link_type: DiscoveryResultType | "other" }
    }

export function trackDiscovery(usage: DiscoveryUsage) {
  window.dispatchEvent(
    new CustomEvent(DISCOVERY_USAGE_EVENT, { detail: usage }),
  )
}
