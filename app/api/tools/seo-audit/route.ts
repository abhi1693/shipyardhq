import { NextResponse } from "next/server"
import { z } from "zod"

import {
  fetchPublicHtml,
  fetchPublicResource,
  normalizePublicUrl,
} from "@/lib/server/public-html"
import { consumeToolsRequest } from "@/lib/server/tools-rate-limit"
import { analyzeSeoHtml } from "@/lib/tools/seo-audit"

const documentTypes = {
  html: ["text/html", "application/xhtml+xml"],
  xml: ["application/xml", "text/xml", "text/plain"],
  markdown: ["text/markdown", "text/plain", "text/x-markdown"],
  schema: [
    "text/html",
    "application/xhtml+xml",
    "application/json",
    "application/ld+json",
    "text/plain",
  ],
} as const

const BodySchema = z.object({
  urls: z.array(z.string().trim().min(1).max(2048)).min(1).max(10),
  documentType: z.enum(["html", "xml", "markdown", "schema"]).optional(),
  bulk: z.boolean().optional(),
  includeSiteFiles: z.boolean().optional().default(false),
})

async function inspectSiteFiles(finalUrl: string) {
  const origin = new URL(finalUrl).origin
  const [robots, sitemap] = await Promise.allSettled([
    fetchPublicResource(`${origin}/robots.txt`, "text/plain,*/*"),
    fetchPublicResource(
      `${origin}/sitemap.xml`,
      "application/xml,text/xml,*/*",
    ),
  ])
  const robotsValue = robots.status === "fulfilled" ? robots.value : null
  const sitemapValue = sitemap.status === "fulfilled" ? sitemap.value : null
  return {
    robotsTxt: {
      found: Boolean(robotsValue),
      mentionsSitemap: /(?:^|\n)\s*sitemap\s*:/i.test(robotsValue?.body ?? ""),
    },
    sitemap: {
      found: Boolean(
        sitemapValue && /<(?:urlset|sitemapindex)\b/i.test(sitemapValue.body),
      ),
    },
  }
}

export async function POST(request: Request) {
  const rate = consumeToolsRequest(request)
  if (!rate.allowed)
    return NextResponse.json(
      { error: "Too many scans. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    )
  const parsed = BodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success)
    return NextResponse.json(
      { error: "Provide between one and ten valid URLs." },
      { status: 400 },
    )
  if (parsed.data.documentType) {
    const { urls, documentType } = parsed.data
    if (urls.length > 2)
      return NextResponse.json(
        { error: "Choose up to two public document URLs." },
        { status: 400 },
      )
    const allowed = documentTypes[documentType]
    try {
      const fetched = await Promise.all(
        urls.map(async (url) => {
          return fetchPublicResource(url, allowed.join(","), allowed)
        }),
      )
      return NextResponse.json(
        {
          documents: fetched.map((page) => page.body),
          finalUrls: fetched.map((page) => page.finalUrl),
        },
        { headers: { "Cache-Control": "no-store" } },
      )
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Unable to retrieve the public document.",
        },
        { status: 422 },
      )
    }
  }
  const valid = new Set<string>()
  const rejected: { url: string; error: string }[] = []
  for (const input of parsed.data.urls) {
    try {
      valid.add(normalizePublicUrl(input).toString())
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Enter a public URL."
      if (!parsed.data.bulk)
        return NextResponse.json({ error: message }, { status: 400 })
      rejected.push({ url: input, error: message })
    }
  }
  const unique = [...valid]
  const settled = await Promise.allSettled(
    unique.map(async (url) => {
      const page = await fetchPublicHtml(url)
      const siteFiles =
        !parsed.data.bulk && parsed.data.includeSiteFiles && unique.length === 1
          ? await inspectSiteFiles(page.finalUrl)
          : {}
      return analyzeSeoHtml({ ...page, html: page.body, ...siteFiles })
    }),
  )
  const results = settled.map((result, index) =>
    result.status === "fulfilled"
      ? { url: unique[index], audit: result.value }
      : {
          url: unique[index],
          error:
            result.reason instanceof Error
              ? result.reason.message
              : "The page could not be scanned.",
        },
  )
  return NextResponse.json(
    { results: [...results, ...rejected] },
    { headers: { "Cache-Control": "no-store" } },
  )
}
