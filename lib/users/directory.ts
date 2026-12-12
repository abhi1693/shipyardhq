import { directoryPageNumber } from "@/lib/directory-url"
import type { StrOrArr } from "@/lib/urlParams"

export type MakerDirectorySearch = Promise<{
  page?: StrOrArr
  q?: StrOrArr
  category?: StrOrArr
}>

export function makerNameQuery(raw?: StrOrArr) {
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === "string"
    ? value.trim().replace(/\s+/g, " ").slice(0, 80)
    : ""
}

export function makerDirectoryParams(params: Awaited<MakerDirectorySearch>) {
  const category = Array.isArray(params.category)
    ? params.category[0]
    : params.category
  return {
    category: category?.trim() || undefined,
    page: directoryPageNumber(params.page),
    query: makerNameQuery(params.q),
  }
}
