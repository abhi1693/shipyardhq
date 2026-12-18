// Preserve nearby headings and examples while keeping menus out of the model context.
export function productPageText(html: string) {
  const body = html.replace(
    /<!--[\s\S]*?-->|<(script|style|svg|template|nav|footer|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
    " ",
  )
  const main = body.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]
  const text = (main?.trim() || body)
    .replace(/<\/?(?:h[1-6]|p|li|section|div|br|tr|dt|dd)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
  const lines = text
    .split(/\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
  return [...new Set(lines)].join("\n").slice(0, 12000)
}

function comparable(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

export function reviewDescription(
  description: string | null | undefined,
  evidence: string[] | null | undefined,
  sources: string[],
  tagline?: string | null,
) {
  if (!description?.trim() || description.length > 4600) return undefined
  const numbers = (text: string) => text.match(/\d+(?:[.,]\d+)*%?/g) ?? []
  const sourceNumbers = new Set(sources.flatMap(numbers))
  if (numbers(description).some((n) => !sourceNumbers.has(n))) return undefined
  const copy = comparable(description)
  const documents = sources.map(comparable)
  const paragraphs = description
    .split(/\n\s*\n/)
    .map(comparable)
    .filter(Boolean)
  if (
    new Set(paragraphs).size !== paragraphs.length ||
    paragraphs.some(
      (paragraph) =>
        paragraph.length >= 80 &&
        documents.some((doc) => doc.includes(paragraph)),
    )
  )
    return undefined
  const supported =
    evidence?.length &&
    evidence.length <= 6 &&
    evidence.every((quote) => {
      const fragment = comparable(quote)
      return (
        fragment.length >= 6 && documents.some((doc) => doc.includes(fragment))
      )
    })
  if (
    !supported ||
    !copy ||
    copy === comparable(tagline ?? "") ||
    documents.some((doc) => doc.includes(copy))
  )
    return undefined
  if (
    /^\s*(?:#(?!##\s)|[-*+]\s|(?:###\s+)?\*{0,2}(?:overview|conclusion|key features|target audience|use cases|pricing (?:details|information) (?:is|are) (?:not|unavailable)|benefits\s*\/\s*value proposition)\b)/im.test(
      description,
    )
  )
    return undefined
  if (/!?\[[^\]]*\]\(|https?:\/\/|<\/?[a-z][^>]*>/i.test(description))
    return undefined
  return description.trim()
}
