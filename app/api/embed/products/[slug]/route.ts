import { NextRequest, NextResponse } from "next/server"

import { readFileSync } from "node:fs"
import path from "node:path"

import prisma from "@/lib/prisma"
import { siteConfig } from "@/lib/siteConfig"

type Theme = "light" | "dark"
type BadgeType = "featured"

type RouteContext = {
  params: Promise<{ slug: string }>
}

const DEFAULT_THEME: Theme = "light"
const DEFAULT_TYPE: BadgeType = "featured"

const CACHE_CONTROL =
  "public, max-age=300, s-maxage=300, stale-while-revalidate=600"

let cachedBrandPathData: string | null = null

function getBrandPathData(): string | null {
  if (cachedBrandPathData) return cachedBrandPathData
  try {
    const filePath = path.join(process.cwd(), "public", "brand.svg")
    const svg = readFileSync(filePath, "utf8")
    const match = svg.match(/<path\s+d="([^"]+)"/)
    if (!match?.[1]) return null
    cachedBrandPathData = match[1]
    return cachedBrandPathData
  } catch {
    return null
  }
}

const THEME_STYLES = {
  light: {
    card: "#ffffff",
    border: "#bdd4ca",
    text: "#17373a",
    accent: "#246854",
    panel: "#184d42",
    mark: "#ffffff",
  },
  dark: {
    card: "#102c2c",
    border: "#497367",
    text: "#f5fffb",
    accent: "#9fe1c2",
    panel: "#9be5c3",
    mark: "#16433a",
  },
} satisfies Record<Theme, Record<string, string>>

function parseParam<T extends string>(
  value: string | null,
  allowed: readonly T[],
  fallback: T,
): T {
  if (!value) return fallback
  const normalized = value.toLowerCase()
  return allowed.includes(normalized as T) ? (normalized as T) : fallback
}

function buildBaseSvg(options: {
  theme: Theme
  badgeType: BadgeType
  slug: string
  productName: string
}): string {
  const { card, border, text, accent, panel, mark } =
    THEME_STYLES[options.theme]
  const brand = getBrandPathData()
  // Center the ink bounds of brand.svg and flip its bottom-up coordinates.
  const anchor = brand
    ? `<path transform="translate(71 68) scale(.0155 -.0155) translate(-5120 -5310)" d="${brand}"/>`
    : '<text x="71" y="92" text-anchor="middle" font-size="72" font-weight="700">S</text>'

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="502" height="164" viewBox="0 0 502 164" role="img" aria-label="Featured on ${siteConfig.name}">
  <rect x="1" y="1" width="500" height="162" rx="14" fill="${card}" stroke="${border}" stroke-width="2"/>
  <defs>
    <clipPath id="emblem">
      <path d="M14 0H142V164H14A14 14 0 0 1 0 150V14A14 14 0 0 1 14 0Z"/>
    </clipPath>
  </defs>
  <g clip-path="url(#emblem)" fill="${mark}">
    <rect width="142" height="164" fill="${panel}"/>
    ${anchor}
    <path d="M111 29Q112 37 119 38Q112 39 111 47Q110 39 103 38Q110 37 111 29Z"/>
    <path fill="none" stroke="${mark}" stroke-opacity=".36" stroke-width="2"
      d="M-72 127q41-16 82 0t82 0 82 0
         M-72 136q41-16 82 0t82 0 82 0
         M-72 145q41-16 82 0t82 0 82 0
         M-72 154q41-16 82 0t82 0 82 0
         M-72 163q41-16 82 0t82 0 82 0"/>
  </g>
  <g font-family="Arial, Helvetica, sans-serif" font-weight="700">
    <text x="175" y="61" fill="${accent}" font-size="21" letter-spacing="3.5">FEATURED ON</text>
    <text x="173" y="118" fill="${text}" font-size="48" letter-spacing="-1.3" textLength="286" lengthAdjust="spacingAndGlyphs">${siteConfig.name}</text>
  </g>
  <path d="M442 60l20-20m-17 0h17v17" fill="none" stroke="${accent}" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`.trim()
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { slug } = await context.params
  const url = _req.nextUrl
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { name: true },
  })
  if (!product) {
    return new NextResponse("Badge not found", {
      status: 404,
      headers: { "Content-Type": "text/plain" },
    })
  }
  const productName = product?.name ?? slug
  const theme = parseParam<Theme>(
    url.searchParams.get("theme"),
    ["light", "dark"],
    DEFAULT_THEME,
  )
  const badgeType = parseParam<BadgeType>(
    url.searchParams.get("type"),
    ["featured"],
    DEFAULT_TYPE,
  )

  const svg = buildBaseSvg({
    theme,
    badgeType,
    slug,
    productName,
  })

  const headers = new Headers({
    "Cache-Control": CACHE_CONTROL,
    "Content-Type": "image/svg+xml",
  })

  return new NextResponse(svg, { status: 200, headers })
}
