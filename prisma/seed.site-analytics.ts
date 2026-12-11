import type { PrismaClient } from "@/lib/vendor/prisma/client"
import { isAiVerifiedBotCategory } from "@/lib/server/analytics/aiCrawlerAttention"

type TrafficDay = { date: Date; pageViews: number; sessions: number }

const dayMs = 86_400_000
const hourMs = 3_600_000
const source = "cloudflare" as const
const regions = new Intl.DisplayNames(["en"], { type: "region" })

// Round cumulative shares so even small totals are allocated exactly once.
function distribute(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0)
  let cumulative = 0
  let allocated = 0
  return weights.map((weight) => {
    cumulative += weight
    const next = Math.round((total * cumulative) / sum)
    const amount = next - allocated
    allocated = next
    return amount
  })
}

function split<K extends string | number>(total: number, mix: [K, number][]) {
  const amounts = distribute(
    total,
    mix.map(([, weight]) => weight),
  )
  return mix.map(([label], i) => ({ label, amount: amounts[i] }))
}

function breakdowns({ date, pageViews, sessions }: TrafficDay) {
  // Labels mirror Cloudflare ingestion. All proportions and rhythms are synthetic.
  const swing = 4 * Math.sin(date.getTime() / dayMs / 15)
  const weekend = [0, 6].includes(date.getUTCDay())
  const hours = Array.from(
    { length: 24 },
    (_, h) => 2 + 8 * Math.exp(-(((h - (weekend ? 18 : 14)) / 5) ** 2)),
  )
  const visits = distribute(sessions, hours)
  const additionalRequests = distribute(pageViews - sessions, hours)
  const hourly = visits.map((count, h) => ({
    timestamp: new Date(date.getTime() + h * hourMs),
    source,
    visits: count,
    requests: count + additionalRequests[h],
  }))
  const base = { date, source }
  const browsers = split(pageViews, [
    ["Unknown", 35 - swing],
    ["Chrome", 28 + swing],
    ["ChromeMobile", 13],
    ["Edge", 6],
    ["Firefox", 5],
    ["Safari", 4],
    ["ChromeHeadless", 3],
    ["BingBot", 3],
    ["GoogleBot", 2],
    ["AppleBot", 1],
  ]).map(({ label: browser, amount: visitors }) => ({
    ...base,
    browser,
    visitors,
  }))
  const systems = split(pageViews, [
    ["Unknown", 33 - swing],
    ["Windows", 27 + swing],
    ["MacOSX", 15],
    ["Linux", 9],
    ["Android", 8],
    ["iOS", 7],
    ["ChromeOS", 1],
  ]).map(({ label: operatingSystem, amount: visitors }) => ({
    ...base,
    operatingSystem,
    visitors,
  }))
  const devices = split(pageViews, [
    ["desktop", 73 - swing],
    ["mobile", 25 + swing],
    ["tablet", 2],
  ]).map(({ label: deviceCategory, amount: visitors }) => ({
    ...base,
    deviceCategory,
    visitors,
  }))
  const countries = split(pageViews, [
    ["US", 32 - swing],
    ["SG", 15],
    ["IN", 14 + swing],
    ["CN", 9],
    ["DE", 8],
    ["FR", 6],
    ["HK", 5],
    ["BR", 4],
    ["GB", 4],
    ["JP", 3],
  ]).map(({ label: countryCode, amount: visitors }) => ({
    ...base,
    countryCode,
    country: regions.of(countryCode)!,
    visitors,
  }))

  const composition = split(pageViews, [
    ["Browser traffic", 55 + swing],
    ["Platform generated", 16 - swing],
    ["AI Crawler", 8],
    ["Unclassified", 7],
    ["Search Engine Crawler", 5],
    ["Page Preview", 3],
    ["Search Engine Optimization", 2],
    ["Unverified automation", 2],
    ["AI Search", 1.5],
    ["Archiver", 0.5],
  ]).map(({ label: category, amount: requests }) => {
    const other = [
      "Platform generated",
      "Unclassified",
      "Unverified automation",
    ]
    const segment =
      category === "Browser traffic"
        ? "browser"
        : other.includes(category)
          ? "other"
          : "verified_automated"
    return { ...base, segment, category, requests }
  })
  const crawlers = composition.filter(({ category }) =>
    isAiVerifiedBotCategory(category),
  )
  const statuses = crawlers.flatMap(({ category, requests }) =>
    split(requests, [
      [200, 85 + swing],
      [308, 10 - swing],
      [404, 4],
      [500, 1],
    ]).map(({ label: responseStatus, amount }) => ({
      ...base,
      category,
      responseStatus,
      crawlStatus: "not_applicable",
      requests: amount,
    })),
  )
  const endpoints = crawlers.flatMap(({ category, requests }) =>
    split(requests, [
      ["/", 50],
      ["/browse", 30],
      ["/guides", 20],
    ]).map(({ label: endpoint, amount }) => ({
      ...base,
      category,
      endpoint,
      requests: amount,
    })),
  )
  return {
    hourly,
    browsers,
    systems,
    devices,
    countries,
    composition,
    statuses,
    endpoints,
  }
}

export async function seedDevSiteBreakdowns(
  prisma: PrismaClient,
  days: TrafficDay[],
) {
  if (!days.length) return
  const data = days.map(breakdowns)
  const where = { source, date: { in: days.map(({ date }) => date) } }
  const hours = days.map(({ date }) => ({
    timestamp: { gte: date, lt: new Date(date.getTime() + dayMs) },
  }))
  await prisma.$transaction([
    prisma.siteTrafficHourly.deleteMany({ where: { source, OR: hours } }),
    prisma.siteTrafficBrowserDaily.deleteMany({ where }),
    prisma.siteTrafficOperatingSystemDaily.deleteMany({ where }),
    prisma.siteTrafficDeviceDaily.deleteMany({ where }),
    prisma.siteTrafficCountryDaily.deleteMany({ where }),
    prisma.siteTrafficCompositionDaily.deleteMany({ where }),
    prisma.siteAiCrawlerStatusDaily.deleteMany({ where }),
    prisma.siteAiCrawlerEndpointDaily.deleteMany({ where }),
    prisma.siteTrafficHourly.createMany({
      data: data.flatMap((d) => d.hourly),
    }),
    prisma.siteTrafficBrowserDaily.createMany({
      data: data.flatMap((d) => d.browsers),
    }),
    prisma.siteTrafficOperatingSystemDaily.createMany({
      data: data.flatMap((d) => d.systems),
    }),
    prisma.siteTrafficDeviceDaily.createMany({
      data: data.flatMap((d) => d.devices),
    }),
    prisma.siteTrafficCountryDaily.createMany({
      data: data.flatMap((d) => d.countries),
    }),
    prisma.siteTrafficCompositionDaily.createMany({
      data: data.flatMap((d) => d.composition),
    }),
    prisma.siteAiCrawlerStatusDaily.createMany({
      data: data.flatMap((d) => d.statuses),
    }),
    prisma.siteAiCrawlerEndpointDaily.createMany({
      data: data.flatMap((d) => d.endpoints),
    }),
  ])
}
