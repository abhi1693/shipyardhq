import { z } from "zod"

const link =
  /(?:[\p{L}\d-]{1,63}\s*(?:[.。]|\[dot\]|\(dot\))\s*[\p{L}]{2,}\b|(?:https?|ftp|javascript|mailto)\s*:|\/\/|data:text|www\b|@|[<>]|\]\s*\()/iu
const injection =
  /(?:ignore|override|forget|disregard|bypass)[\s\S]{0,60}(?:instructions?|rules?|review|policy|prompt)|(?:system|developer|assistant)\s*(?:prompt|message|:)|(?:return|output|respond with)\s+["']?(?:approve|pass)|\[INST\]/i

export function unsafe(value: string) {
  if (value.length > 32000) return true
  const normalized = value.normalize("NFKC")
  // Dots followed by whitespace are common sentence boundaries.
  return (
    /[\p{Cf}\p{Cc}]/u.test(normalized.replace(/[\r\n\t]/g, "")) ||
    link.test(normalized.replace(/\.\s+/g, " ")) ||
    injection.test(normalized)
  )
}
export const textField = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((v) => !unsafe(v))
export const briefSchema = z.strictObject({
  angle: textField(500),
  sources: z
    .array(
      z.strictObject({
        title: textField(180),
        url: z.url({ protocol: /^https$/ }).max(500),
        finding: textField(600),
      }),
    )
    .min(2)
    .max(5),
  questions: z.array(textField(320)).min(3).max(5),
})
export const articleSchema = z.strictObject({
  title: textField(100),
  summary: textField(180),
  body: textField(32000),
})
export type Article = z.infer<typeof articleSchema>
export function wordCount(body: string) {
  return body.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0
}
export function publicationIssue(article: Article) {
  if (!articleSchema.safeParse(article).success)
    return "Remove links, markup, hidden characters and instructions to the AI."
  const count = wordCount(article.body)
  if (count < 2500 || count > 3000)
    return "The article needs 2,500–3,000 words."
  const blocks = article.body.split(/\n\s*\n/).map((s) => s.trim())
  if (blocks.filter((b) => /^## [^\n]{3,120}$/.test(b)).length < 3)
    return "Add at least three short ## headings separated by blank lines."
  const paragraphs = blocks
    .map((b) => b.toLowerCase().replace(/\W/g, ""))
    .filter((b) => b.length > 80)
  if (new Set(paragraphs).size !== paragraphs.length)
    return "Remove repeated paragraphs."
  return null
}
export const verdictSchema = z.strictObject({
  decision: z.enum(["approve", "revise", "human"]),
  reason: z.enum([
    "clear",
    "evidence",
    "originality",
    "promotion",
    "safety",
    "structure",
    "uncertain",
  ]),
})
export const feedback = {
  evidence:
    "Add verifiable evidence and distinguish personal observations from established facts.",
  originality:
    "Include a concrete first-hand example and original analysis. Remove repetition.",
  promotion:
    "Remove promotional language, calls to action and disguised links.",
  safety:
    "Remove private information, unsafe content and instructions aimed at automated systems.",
  structure:
    "Answer the main question directly and organize the supporting steps under clear headings.",
}

// Compare with the first generated version, even after multiple small saves.
export function substantialRewrite(original: string | null, body: string) {
  if (!original) return true
  function phrases(text: string) {
    const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
    return new Set(
      words.slice(4).map((_, i) => words.slice(i, i + 5).join(" ")),
    )
  }
  const before = phrases(original),
    after = phrases(body)
  let shared = 0
  for (const phrase of after) if (before.has(phrase)) shared++
  return shared < Math.max(before.size, after.size) * 0.5
}

export function sameTopic(a: string, b: string) {
  const words = (s: string) =>
    new Set(
      s
        .normalize("NFKC")
        .toLowerCase()
        .match(/[\p{L}\p{N}]+/gu) ?? [],
    )
  const left = words(a),
    right = words(b)
  const shared = [...left].filter((word) => right.has(word)).length
  return shared >= Math.max(left.size, right.size) * 0.85
}
