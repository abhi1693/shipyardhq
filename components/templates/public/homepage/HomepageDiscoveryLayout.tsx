import Link from "next/link"
import { Suspense } from "react"
import {
  Bookmark,
  ChartNoAxesCombined,
  LayoutGrid,
  List,
  Send,
} from "lucide-react"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import {
  BROWSE_PATH,
  HOME_PATH,
  LEADERBOARD_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  PRICING_PATH,
  categoryPath,
} from "@/lib/routes"
import type { ProductCategorySummary } from "@/lib/products/categories"

const links = [
  { label: "This week", href: HOME_PATH, icon: List },
  { label: "Browse products", href: BROWSE_PATH, icon: LayoutGrid },
  { label: "Leaderboard", href: LEADERBOARD_PATH, icon: ChartNoAxesCombined },
  { label: "Launch placements", href: PRICING_PATH, icon: Bookmark },
]

export function EditionCategoryNav({
  categories,
}: {
  categories: ProductCategorySummary[]
}) {
  if (!categories.length) return null
  return (
    <nav aria-label="Discover by category">
      <h2>Discover by category</h2>
      {categories.map(
        (category) =>
          category.slug && (
            <Link key={category.slug} href={categoryPath(category.slug)}>
              {category.name}
            </Link>
          ),
      )}
    </nav>
  )
}

export function HomepageDiscoveryLayout({
  categories,
  children,
  sponsors,
  sponsorOverflow,
  hero,
  highlights,
}: {
  categories: React.ReactNode
  children: React.ReactNode
  hero?: React.ReactNode
  highlights?: React.ReactNode
  sponsors: React.ReactNode
  sponsorOverflow?: React.ReactNode
}) {
  return (
    <div className="edition-shell" data-homepage-discovery>
      <Suspense fallback={null}>
        <aside className="edition-left" aria-label="Discovery sidebar">
          <div className="edition-left-nav">
            <nav aria-label="Discovery">
              <h2>Explore</h2>
              {links.map(({ label, href, icon: Icon }) => (
                <Link key={href} href={href}>
                  <Icon size={16} aria-hidden />
                  {label}
                </Link>
              ))}
            </nav>
            {categories}
            <div className="edition-submit">
              <Send size={16} aria-hidden />
              <h2>Launching a product?</h2>
              <p>Give it a public page on Shipyard.</p>
              <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
                List your product free
              </Link>
            </div>
          </div>
          <div className="edition-carbon" data-public-ad-slot>
            <CarbonAd pathname={HOME_PATH} variant="standard" />
          </div>
        </aside>
      </Suspense>
      <div className="edition-opening">
        <div className="edition-first-screen">
          {hero}
          {sponsors}
        </div>
        {sponsorOverflow}
      </div>
      <div className="edition-feed">{children}</div>
      {highlights}
    </div>
  )
}
