import { fromMarkdown } from "mdast-util-from-markdown"
import { toString } from "mdast-util-to-string"
import type { RootContent } from "mdast"
import type { Directory } from "./catalog"

// Copy is authored in Markdown, stored in PostgreSQL and rendered as a small
// subset of Markdown. Inline links can only reference another directory guide.
const link = /\[([^\[\]\n]+)\]\(\/directories\/([a-z0-9-]+)\)/g

export function readGuideFile(source: string) {
  const [title, description, ...sections] = source
    .trim()
    .replaceAll("\r\n", "\n")
    .split(/\n[ \t]*\n+/)
  if (!title?.startsWith("# ") || !description || !sections.length) return null
  return {
    headline: title.slice(2).trim(),
    searchDescription: description.trim(),
    article: sections.join("\n\n"),
  }
}

export function validArticle(source: string) {
  const { children } = fromMarkdown(source)
  const headings = new Set<string>()
  const allowed = (node: RootContent): boolean => {
    switch (node.type) {
      case "text":
        return true
      case "link": {
        const markup = source.slice(
          node.position?.start.offset,
          node.position?.end.offset,
        )
        return (
          /^\[([^\[\]\n]+)\]\(\/directories\/[a-z0-9-]+\)$/.test(markup) &&
          node.children.every((c) => c.type === "text") &&
          !!toString(node).trim()
        )
      }
      case "heading": {
        const heading = toString(node).trim().toLowerCase()
        if (!heading || node.depth !== 2 || headings.has(heading)) return false
        headings.add(heading)
        return node.children.every((c) => c.type === "text")
      }
      case "paragraph":
      case "blockquote":
      case "strong":
      case "emphasis":
        return node.children.every(allowed)
      default:
        return false
    }
  }
  return (
    children[0]?.type === "heading" &&
    children.every(
      (n, i) =>
        allowed(n) &&
        (n.type !== "heading" ||
          children[i + 1]?.type === "paragraph" ||
          (children[i + 1]?.type === "blockquote" &&
            children[i + 2]?.type === "paragraph")),
    )
  )
}

export function articleReferences(article: string) {
  return [...new Set(Array.from(article.matchAll(link), (m) => m[2]))]
}

// A paused destination remains readable in the comparison but never creates
// a link to a missing guide. Markdown clients get absolute links.
export function linkArticle(
  article: string,
  directories: Pick<Directory, "slug">[],
  base = "",
) {
  const live = new Set(directories.map((d) => d.slug))
  return article.replace(link, (_match, label: string, slug: string) =>
    live.has(slug) ? `[${label}](${base}/directories/${slug})` : label,
  )
}

export function articleText(article: string) {
  return fromMarkdown(article)
    .children.map((block) => toString(block))
    .join("\n")
}
