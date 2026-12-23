export const browseSortLabelMap = {
  relevance: "Relevance",
  new: "Newest",
  votes: "Popular",
  az: "A–Z",
} as const

export type BrowseSort = keyof typeof browseSortLabelMap

export function isBrowseSort(value: unknown): value is BrowseSort {
  return typeof value === "string" && Object.hasOwn(browseSortLabelMap, value)
}

export function directorySort(value: unknown) {
  return value === "votes" || value === "az" ? value : "new"
}
