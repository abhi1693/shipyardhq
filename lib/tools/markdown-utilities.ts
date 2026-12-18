import { fromMarkdown } from "mdast-util-from-markdown"
import { toString } from "mdast-util-to-string"
import type { RootContent } from "mdast"
function allNodes(source: string) {
  const nodes: RootContent[] = []
  const pending = fromMarkdown(source).children.reverse()
  while (pending.length) {
    const n = pending.pop()!
    nodes.push(n)
    if ("children" in n)
      for (let i = n.children.length - 1; i >= 0; i--)
        pending.push(n.children[i])
  }
  return nodes
}
export function markdownLinks(source: string) {
  const links = allNodes(source).flatMap((n) =>
    n.type === "link" || n.type === "image"
      ? [`${toString(n) || "(no label)"} · ${n.url}`]
      : [],
  )
  return [...new Set(links)].join("\n") || "No inline links found."
}
export function markdownContents(source: string) {
  const headings = allNodes(source).filter((n) => n.type === "heading")
  if (!headings.length) return "No headings found."
  const depth = Math.min(...headings.map((n) => n.depth))
  const used = new Set<string>()
  return headings
    .map((h) => {
      const title = toString(h).trim()
      const base = title
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "")
        .replace(/\s/g, "-")
      let anchor = base,
        index = 0
      while (used.has(anchor)) anchor = `${base}-${++index}`
      used.add(anchor)
      return `${"  ".repeat(h.depth - depth)}- [${title.replace(/[[\]\\]/g, "\\$&")}](#${anchor})`
    })
    .join("\n")
}
