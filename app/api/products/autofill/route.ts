import { productOverview } from "@/lib/server/productEditorialSource"
import { NextResponse } from "next/server"
import { z } from "zod"
import { auth } from "@clerk/nextjs/server"

import { requestStructured, RouterError } from "@/lib/server/aiRouter"
import {
  autofillPrompt,
  autofillSchema,
  descriptionPrompt,
  descriptionSchema,
} from "@/lib/server/productWriting"
import {
  fetchPublicResource,
  normalizePublicUrl,
} from "@/lib/server/public-html"
import { getActiveUserByClerkId } from "@/lib/server/userStatus"
import {
  productPageText,
  reviewDescription,
} from "@/lib/productWizard/description"
import { normalizeProductAutofill } from "@/lib/productWizard/autofill"
import { MAX_DESCRIPTION_LENGTH } from "@/lib/productWizard/constants"
import {
  productMatches,
  resolveMatches,
  shortlist,
} from "@/lib/server/productMatches"
import { pricingSignals, resolvePricing } from "@/lib/server/productPricing"

const RequestSchema = z.object({
  url: z.url(),
  makerAnswers: z
    .object({
      audience: z.string().trim().max(600).optional(),
      workflow: z.string().trim().min(1).max(600),
      outcome: z.string().trim().max(600).optional(),
      difference: z.string().trim().max(600).optional(),
    })
    .optional(),
  descriptionOnly: z.boolean().optional(),
  descriptionGuidance: z.string().max(MAX_DESCRIPTION_LENGTH).optional(),
})

const htmlTypes = ["text/html", "application/xhtml+xml"]
function readPage(url: string, signal: AbortSignal) {
  return fetchPublicResource(url, htmlTypes.join(","), htmlTypes, signal)
}

const FETCH_TIMEOUT_MS = 8000
const MAX_CONTENT_CHARS = 12000
const PRICING_PATHS = [
  "/pricing",
  "/pricing/",
  "/plans",
  "/plans/",
  "/pricing/index.html",
  "/plans/index.html",
]
function extractTitle(html: string) {
  const match = html.match(/<title[^>]*>([^<]*)<\/title>/i)
  return match ? match[1].trim() : null
}

type MetaTag = Record<string, string>

function parseMetaTags(html: string): MetaTag[] {
  const tags: MetaTag[] = []
  const metaRegex = /<meta\s+[^>]*>/gi
  let match: RegExpExecArray | null
  while ((match = metaRegex.exec(html))) {
    const tag = match[0]
    const attrs: MetaTag = {}
    const attrRegex = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi
    let attrMatch: RegExpExecArray | null
    while ((attrMatch = attrRegex.exec(tag))) {
      const [, rawKey, dq, sq, bare] = attrMatch
      const key = rawKey.toLowerCase()
      const value = (dq ?? sq ?? bare ?? "").trim()
      if (key) attrs[key] = value
    }
    if (Object.keys(attrs).length) tags.push(attrs)
  }
  return tags
}

function extractMetaContent(html: string, keys: string[]): string | null {
  if (!keys.length) return null
  const target = new Set(keys.map((k) => k.toLowerCase()))
  for (const attrs of parseMetaTags(html)) {
    const metaKey =
      attrs["name"]?.toLowerCase() ?? attrs["property"]?.toLowerCase()
    if (metaKey && target.has(metaKey)) {
      const content = attrs["content"]?.trim()
      if (content) return content
    }
  }
  return null
}

function extractMetaKeywords(html: string): string[] {
  const raw = extractMetaContent(html, ["keywords"])
  if (!raw) return []
  return raw
    .split(/[,;\n\r]+/)
    .map((keyword) => keyword.trim())
    .filter(Boolean)
    .slice(0, 12)
}

type PricingContext = {
  url: string
  metaDescription?: string | null
  ogDescription?: string | null
  twitterDescription?: string | null
  keywords?: string[]
  snippet?: string
}

async function fetchPricingContext(
  baseUrl: URL,
  requestSignal: AbortSignal,
): Promise<PricingContext | null> {
  const signal = AbortSignal.any([requestSignal, AbortSignal.timeout(2500)])
  const seen = new Set<string>()
  for (const path of PRICING_PATHS) {
    if (signal.aborted) break
    let pricingUrl: URL
    try {
      pricingUrl = new URL(path, baseUrl)
    } catch {
      continue
    }
    const href = pricingUrl.toString()
    if (seen.has(href)) continue
    seen.add(href)
    if (href === baseUrl.toString()) continue

    try {
      const { body: html, finalUrl } = await readPage(href, signal)
      if (new URL(finalUrl).origin !== baseUrl.origin) continue
      const metaDescription = extractMetaContent(html, ["description"])
      const ogDescription = extractMetaContent(html, ["og:description"])
      const twitterDescription = extractMetaContent(html, [
        "twitter:description",
      ])
      const keywords = extractMetaKeywords(html).map((keyword) =>
        keyword.toLowerCase(),
      )
      const snippet = productPageText(
        html.replace(/<(del|s|strike)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " "),
      ).slice(0, MAX_CONTENT_CHARS)
      if (!snippet && !metaDescription && !keywords.length) continue
      return {
        url: href,
        metaDescription,
        ogDescription,
        twitterDescription,
        keywords,
        snippet,
      }
    } catch {
      continue
    }
  }
  return null
}

export async function POST(request: Request) {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = await getActiveUserByClerkId(userId)
  if (!user) {
    return NextResponse.json({ error: "Account inactive" }, { status: 403 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = RequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: z.flattenError(parsed.error) },
      { status: 400 },
    )
  }

  let base: URL
  try {
    base = normalizePublicUrl(parsed.data.url)
  } catch {
    return NextResponse.json(
      { error: "Enter a public HTTP or HTTPS URL." },
      { status: 400 },
    )
  }

  if (!process.env.AI_ROUTER?.trim()) {
    return NextResponse.json(
      { error: "AI suggestions are temporarily unavailable." },
      { status: 503 },
    )
  }

  let htmlContent: string
  try {
    const page = await readPage(
      base.href,
      AbortSignal.any([request.signal, AbortSignal.timeout(FETCH_TIMEOUT_MS)]),
    )
    htmlContent = page.body
    base = new URL(page.finalUrl)
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      ["TimeoutError", "AbortError"].includes(error.name)
    return NextResponse.json(
      {
        error: timedOut
          ? "Timed out fetching the website"
          : "Unable to fetch website content",
      },
      { status: timedOut ? 408 : 400 },
    )
  }

  const title = extractTitle(htmlContent)
  const brand = extractMetaContent(htmlContent, [
    "og:site_name",
    "application-name",
  ])
  const textSnippet = productPageText(htmlContent).slice(0, 6000)
  const metaDescription = extractMetaContent(htmlContent, ["description"])
  const ogDescription = extractMetaContent(htmlContent, ["og:description"])
  const twitterDescription = extractMetaContent(htmlContent, [
    "twitter:description",
  ])
  const ogTitle = extractMetaContent(htmlContent, ["og:title"])

  const [overview, pricingContext] = await Promise.all([
    productOverview(htmlContent, base, request.signal),
    parsed.data.descriptionOnly
      ? null
      : fetchPricingContext(base, request.signal).catch(() => null),
  ])

  const keywordSet = new Set<string>(
    extractMetaKeywords(htmlContent).map((keyword) => keyword.toLowerCase()),
  )
  for (const keyword of pricingContext?.keywords ?? []) {
    if (keyword) keywordSet.add(keyword.toLowerCase())
  }
  const metaKeywords = Array.from(keywordSet)
    .filter((k) => k.length <= 48)
    .slice(0, 16)

  const descriptionSources = {
    page: textSnippet,
    overview: overview
      .split("\n")
      .filter((line) => !textSnippet.includes(line))
      .join("\n")
      .slice(0, 2500),
    summaries: [
      ...new Set(
        [metaDescription, ogDescription, twitterDescription]
          .filter(
            (value): value is string => !!value && !textSnippet.includes(value),
          )
          .map((value) => value.slice(0, 400)),
      ),
    ],
    makerAnswers: parsed.data.makerAnswers,
    makerDraft: parsed.data.descriptionGuidance?.trim() ?? "",
  }

  const packet = {
    title: title?.slice(0, 200),
    brand: brand?.slice(0, 100),
    descriptionSources,
  }
  const sources = [
    descriptionSources.page,
    descriptionSources.overview,
    ...descriptionSources.summaries,
    descriptionSources.makerDraft,
    ...Object.values(descriptionSources.makerAnswers ?? {}),
  ]
  const review = (
    value: z.output<typeof descriptionSchema>,
    tagline?: string | null,
  ) =>
    reviewDescription(
      value.description?.join("\n\n"),
      value.descriptionEvidence,
      sources,
      tagline,
    )

  try {
    if (parsed.data.descriptionOnly) {
      const result = await requestStructured(
        "product_description",
        descriptionSchema,
        descriptionPrompt,
        packet,
        request.signal,
      )
      const description = review(result)
      return NextResponse.json({
        needsProductDetails: !description,
        suggestion: { description },
        warnings: [],
      })
    }
    const pricing = pricingSignals([
      pricingContext?.snippet,
      pricingContext?.metaDescription,
      pricingContext?.ogDescription,
      pricingContext?.twitterDescription,
      ...descriptionSources.summaries,
      textSnippet,
    ])
    let catalogUnavailable = false
    const matches = await productMatches(
      [
        packet.title,
        ...descriptionSources.summaries,
        ...metaKeywords,
        textSnippet,
        descriptionSources.overview,
      ].join(" "),
      base.hostname,
    ).catch(() => {
      catalogUnavailable = true
      return shortlist([], [], base.hostname)
    })
    const result = await requestStructured(
      "product_autofill",
      autofillSchema,
      autofillPrompt,
      {
        ...packet,
        site: base.hostname,
        categories: matches.categories.map((c) => c.name),
        alternatives: matches.alternatives.map(
          ({ ref, name, description }) => ({ id: ref, name, description }),
        ),
        metaKeywords,
        pricingSignals: {
          hints: pricing.hints,
          prices: pricing.prices.map(({ ref, amount, context }) => ({
            ref,
            amount,
            context,
          })),
        },
      },
      request.signal,
    )
    // A model cannot add contact details or destinations absent from the site.
    for (const key of [
      "githubUrl",
      "twitterUrl",
      "videoUrl",
      "logoUrl",
      "contactEmail",
    ] as const) {
      const value = result[key]
      if (value && !htmlContent.includes(value)) result[key] = null
    }
    const description = review(result, result.tagline)
    const choices = resolveMatches(
      matches,
      result,
      brand || result.name || title || "",
    )
    const { suggestion, warnings } = normalizeProductAutofill({
      ...result,
      description,
      name: result.name || brand || ogTitle || title,
      keywords: result.keywords.length
        ? result.keywords
        : metaKeywords.slice(0, 6),
      ...choices,
      pricingModel: null,
      ...resolvePricing(pricing, result.pricingModel, result.priceRef),
    })
    if (catalogUnavailable)
      warnings.push(
        "Catalog suggestions unavailable. Choose categories and alternatives manually.",
      )
    return NextResponse.json({
      needsProductDetails: !suggestion.description,
      suggestion,
      warnings,
    })
  } catch (error) {
    if (error instanceof RouterError && error.status === 429) {
      return NextResponse.json(
        { error: "AI suggestions are temporarily unavailable." },
        { status: 503 },
      )
    }
    return NextResponse.json(
      { error: "Failed to generate suggestions" },
      { status: 502 },
    )
  }
}
