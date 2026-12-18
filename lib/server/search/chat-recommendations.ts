import { z } from "zod"
import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"
import { getProductTypeMeta } from "@/lib/product-types/models"
import { productTypePath } from "@/lib/routes"

const recommendationReply = z.object({
  answer: z.string(),
  products: z.array(
    z.object({
      url: z.string(),
      name: z.string().min(1),
      fact: z.string().min(1),
    }),
  ),
  preserveOrder: z.boolean().default(false),
  directory: z.string().nullish(),
  collections: z.array(z.string()).default([]),
})

function inlineText(value: string) {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[\\[\]*_`]/g, "\\$&")
}

export function collectionLink(page: { title: string; url: string }) {
  return `[${inlineText(page.title)}](${page.url})`
}

export function chatProductItem(
  name: string,
  url: string,
  fact: string | null | undefined,
  sponsored = false,
) {
  const link = collectionLink({ title: name, url })
  const heading = `**${link}${sponsored ? " _Sponsored_" : ""}**`
  return fact ? `- ${heading} ${inlineText(fact)}` : `- ${heading}`
}

export function formatChatRecommendations(
  content: string,
  sponsors: { url: string; name: string }[],
  collections: { url: string; title: string }[] = [],
) {
  let value: unknown
  try {
    value = JSON.parse(
      content.trim().replace(/^`{3}(?:json)?\s*|\s*`{3}$/gi, ""),
    )
  } catch {
    return null
  }
  const parsed = recommendationReply.safeParse(value)
  if (!parsed.success) return null
  const { answer, products, preserveOrder, directory } = parsed.data
  const paid = new Map(sponsors.map((product) => [product.url, product.name]))
  const seen = new Set<string>()
  const entries = []
  for (const product of products) {
    const url = URL.parse(product.url)
    if (
      url?.origin !== DEFAULT_APP_BASE_URL ||
      !/^\/products\/[\w%-]+\/?$/.test(url.pathname)
    )
      continue
    const href = url.origin + url.pathname.replace(/\/$/, "")
    if (seen.has(href)) continue
    seen.add(href)
    const sponsored = paid.has(href)
    const name = paid.get(href) ?? product.name
    entries.push({
      sponsored,
      text: chatProductItem(name, href, product.fact, sponsored),
    })
  }
  if (!preserveOrder)
    entries.sort((a, b) => Number(b.sponsored) - Number(a.sponsored))
  const lines = entries.map((entry) => entry.text)
  const type = getProductTypeMeta(directory)
  if (type) {
    const href = new URL(productTypePath(type.slug), DEFAULT_APP_BASE_URL).href
    lines.push(
      `[Browse the full ${type.label.toLowerCase()} directory](${href})`,
    )
  }
  if (!lines.length && answer.trim()) lines.push(answer.trim())
  for (const url of new Set(parsed.data.collections)) {
    const page = collections.find((candidate) => candidate.url === url)
    if (page && !lines.some((line) => line.includes(page.url)))
      lines.push(collectionLink(page))
  }
  return lines.join("\n") || null
}
