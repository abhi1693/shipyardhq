import { NextResponse } from "next/server"
import { z } from "zod"

import {
  fetchPublicHtml,
  normalizePublicUrl,
  PublicHttpError,
} from "@/lib/server/public-html"
import { consumeToolsRequest } from "@/lib/server/tools-rate-limit"

const BodySchema = z.object({
  url: z.string().trim().min(1).max(2048),
  report: z.boolean().optional(),
  agenticBrowsing: z.boolean().optional(),
  strategy: z.enum(["mobile", "desktop"]).default("mobile"),
})

type Metric = { percentile?: number; category?: string }
type Experience = {
  id?: string
  origin_fallback?: boolean
  overall_category?: string
  metrics?: Record<string, Metric>
}
type PsiResponse = {
  error?: { message?: string }
  loadingExperience?: Experience
  originLoadingExperience?: Experience
  lighthouseResult?: {
    runtimeError?: { code?: string }
    fetchTime?: string
    finalUrl?: string
    categories?: Record<
      string,
      {
        title?: string
        score?: number | null
        auditRefs?: { id: string; weight: number; group?: string }[]
      }
    >
    audits?: Record<
      string,
      {
        title?: string
        description?: string
        displayValue?: string
        scoreDisplayMode?: string
        numericValue?: number
        score?: number | null
        details?: {
          overallSavingsMs?: number
          items?: { url?: string; node?: { selector?: string } }[]
        }
      }
    >
  }
}

// Limit evidence to public resource paths. Query strings can contain tokens.
function resourcePaths(items?: { url?: string }[]) {
  const paths = new Set<string>()
  for (const item of items ?? []) {
    if (typeof item?.url !== "string" || !URL.canParse(item.url)) continue
    const url = new URL(item.url)
    if (url.protocol !== "https:" && url.protocol !== "http:") continue
    paths.add((url.host + url.pathname).slice(0, 200))
    if (paths.size === 3) break
  }
  return [...paths]
}

function fieldMetric(
  metrics: Record<string, Metric> | undefined,
  key: string,
  divisor = 1,
) {
  const metric = metrics?.[key]
  return metric?.percentile === undefined
    ? null
    : {
        value: metric.percentile / divisor,
        category: metric.category?.toLowerCase() ?? "unknown",
      }
}

async function pageDeliveryReport(url: URL) {
  try {
    const page = await fetchPublicHtml(url.href)
    return NextResponse.json(
      {
        delivery: {
          url: page.finalUrl,
          html: page.body,
          durationMs: page.responseTimeMs,
          sizeBytes: page.sizeBytes,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    )
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof PublicHttpError
            ? error.message
            : "Shipyard could not read the public page. Check that the URL is public and try again.",
      },
      { status: 422 },
    )
  }
}

export async function POST(request: Request) {
  const rate = consumeToolsRequest(request)
  if (!rate.allowed)
    return NextResponse.json(
      { error: "Too many tests. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    )
  const parsed = BodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success)
    return NextResponse.json(
      { error: "Enter a valid URL and strategy." },
      { status: 400 },
    )
  let target: URL
  try {
    target = normalizePublicUrl(parsed.data.url)
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Enter a public URL." },
      { status: 400 },
    )
  }
  const key = process.env.GOOGLE_PAGESPEED_API_KEY?.trim()
  const endpoint = new URL(
    "https://www.googleapis.com/pagespeedonline/v5/runPagespeed",
  )
  endpoint.searchParams.set("url", target.toString())
  endpoint.searchParams.set("strategy", parsed.data.strategy)
  for (const category of [
    "performance",
    "accessibility",
    "best-practices",
    "seo",
  ])
    endpoint.searchParams.append("category", category)
  const includeAgentic = parsed.data.report && parsed.data.agenticBrowsing
  if (includeAgentic)
    endpoint.searchParams.append("category", "agentic-browsing")
  if (key) endpoint.searchParams.set("key", key)
  if (parsed.data.report) {
    endpoint.searchParams.set(
      "fields",
      "loadingExperience(id,origin_fallback,metrics),originLoadingExperience(id,metrics),lighthouseResult(finalUrl,fetchTime,runtimeError,categories,audits)",
    )
  }
  try {
    const response = await fetch(endpoint, {
      signal: AbortSignal.timeout(90_000),
      cache: "no-store",
    })
    if (response.status === 429 && parsed.data.report)
      return pageDeliveryReport(target)
    const data = (await response.json()) as PsiResponse
    if (!response.ok || data.error) {
      const upstreamMessage = data.error?.message ?? ""
      const quotaLimited =
        response.status === 429 || /quota|rate limit/i.test(upstreamMessage)
      if (
        parsed.data.report &&
        (quotaLimited || response.status >= 500 || response.status === 403)
      )
        return pageDeliveryReport(target)
      return NextResponse.json(
        {
          error: quotaLimited
            ? "The PageSpeed service has reached its current quota. Please try again later."
            : "Google PageSpeed could not analyze this URL. Confirm that the page is public and try again.",
        },
        { status: quotaLimited ? 429 : 502 },
      )
    }
    const lighthouse = data.lighthouseResult
    if (parsed.data.report) {
      if (
        !lighthouse?.audits ||
        !lighthouse.categories ||
        lighthouse.runtimeError?.code
      ) {
        return NextResponse.json(
          {
            error:
              "Google could not measure this page. Check that the URL opens publicly.",
          },
          { status: 422 },
        )
      }
      const audits = lighthouse.audits
      // Include the largest weighted deductions so a low category score has an explanation.
      const findings = Object.entries(lighthouse.categories).flatMap(
        ([category, item]) => {
          if (
            category === "agentic-browsing" ||
            item.score == null ||
            Math.round(item.score * 100) >= 90
          )
            return []
          return (item.auditRefs ?? [])
            .flatMap(({ id, weight }) => {
              const audit = audits[id]
              if (
                !audit?.title ||
                audit.score == null ||
                audit.score >= 1 ||
                weight <= 0
              )
                return []
              return [
                {
                  id,
                  title: audit.title,
                  description: audit.description,
                  impact: weight * (1 - audit.score),
                },
              ]
            })
            .sort((a, b) => b.impact - a.impact)
            .slice(0, 2)
            .map(({ id, title, description }) => ({
              category,
              id,
              title,
              description,
              elements: [
                ...new Set(
                  (audits[id].details?.items ?? []).flatMap((item) =>
                    typeof item?.node?.selector === "string"
                      ? [item.node.selector.slice(0, 300)]
                      : [],
                  ),
                ),
              ].slice(0, 3),
            }))
        },
      )
      return NextResponse.json(
        {
          findings,
          agenticAudits: includeAgentic
            ? (lighthouse.categories["agentic-browsing"]?.auditRefs ?? [])
                .filter((ref) => ref.group !== "hidden")
                .map(({ id }) => {
                  const audit = audits[id]
                  return {
                    id,
                    title: audit?.title ?? id,
                    description: audit?.description,
                    mode: audit?.scoreDisplayMode ?? "unavailable",
                    score: audit?.score ?? null,
                    displayValue: audit?.displayValue,
                  }
                })
            : undefined,
          strategy: parsed.data.strategy,
          lighthouseResult: {
            finalUrl: lighthouse.finalUrl ?? target.href,
            fetchTime: lighthouse.fetchTime,
            categories: Object.fromEntries(
              Object.entries(lighthouse.categories).map(([id, c]) => [
                id,
                { title: c.title ?? id, score: c.score ?? null },
              ]),
            ),
            audits: Object.fromEntries(
              Object.entries(lighthouse.audits)
                .filter(
                  ([id, a]) =>
                    [
                      "largest-contentful-paint",
                      "cumulative-layout-shift",
                      "total-blocking-time",
                      "first-contentful-paint",
                      "speed-index",
                    ].includes(id) || (a.details?.overallSavingsMs ?? 0) > 0,
                )
                .map(([id, a]) => [
                  id,
                  {
                    title: a.title,
                    displayValue: a.displayValue,
                    numericValue: a.numericValue,
                    score: a.score,
                    details: {
                      overallSavingsMs: a.details?.overallSavingsMs,
                      resources: a.details?.overallSavingsMs
                        ? resourcePaths(a.details.items)
                        : undefined,
                    },
                  },
                ]),
            ),
          },
          loadingExperience: data.loadingExperience,
          originLoadingExperience: data.originLoadingExperience,
        },
        { headers: { "Cache-Control": "no-store" } },
      )
    }
    const audits = lighthouse?.audits ?? {}
    const metrics = data.loadingExperience?.metrics
    const score = (key: string) =>
      Math.round((lighthouse?.categories?.[key]?.score ?? 0) * 100)
    const labMetric = (key: string, divisor = 1) =>
      audits[key]?.numericValue === undefined
        ? null
        : audits[key]!.numericValue! / divisor
    const opportunities = Object.entries(audits)
      .flatMap(([id, audit]) =>
        audit.details?.overallSavingsMs && audit.details.overallSavingsMs > 50
          ? [
              {
                id,
                title: audit.title ?? id,
                displayValue: audit.displayValue ?? "",
                savingsMs: Math.round(audit.details.overallSavingsMs),
              },
            ]
          : [],
      )
      .sort((a, b) => b.savingsMs - a.savingsMs)
      .slice(0, 8)
    return NextResponse.json(
      {
        url: lighthouse?.finalUrl ?? target.toString(),
        strategy: parsed.data.strategy,
        fetchedAt: lighthouse?.fetchTime ?? new Date().toISOString(),
        field: {
          overall:
            data.loadingExperience?.overall_category?.toLowerCase() ?? null,
          lcp: fieldMetric(metrics, "LARGEST_CONTENTFUL_PAINT_MS"),
          inp: fieldMetric(metrics, "INTERACTION_TO_NEXT_PAINT"),
          cls: fieldMetric(metrics, "CUMULATIVE_LAYOUT_SHIFT_SCORE", 100),
        },
        lab: {
          performance: score("performance"),
          accessibility: score("accessibility"),
          bestPractices: score("best-practices"),
          seo: score("seo"),
          lcpMs: labMetric("largest-contentful-paint"),
          cls: labMetric("cumulative-layout-shift"),
          tbtMs: labMetric("total-blocking-time"),
          fcpMs: labMetric("first-contentful-paint"),
          speedIndexMs: labMetric("speed-index"),
        },
        opportunities,
      },
      { headers: { "Cache-Control": "no-store" } },
    )
  } catch (error) {
    if (parsed.data.report) return pageDeliveryReport(target)
    return NextResponse.json(
      {
        error:
          error instanceof Error && error.name === "TimeoutError"
            ? "The PageSpeed test timed out. Try again shortly."
            : "The PageSpeed service is temporarily unavailable.",
      },
      { status: 502 },
    )
  }
}
