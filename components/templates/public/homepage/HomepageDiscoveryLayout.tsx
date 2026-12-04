import Link from "next/link"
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

export function HomepageDiscoveryLayout({
  categories,
  children,
  sponsors,
}: {
  categories: ProductCategorySummary[]
  children: React.ReactNode
  sponsors: React.ReactNode
}) {
  return (
    <div className="edition-shell" data-homepage-discovery>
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
          {categories.length > 0 && (
            <nav aria-label="Discover by category">
              <h2>Discover by category</h2>
              {categories.map(
                (category) =>
                  category.slug && (
                    <Link
                      key={category.slug}
                      href={categoryPath(category.slug)}
                    >
                      {category.name}
                    </Link>
                  ),
              )}
            </nav>
          )}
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
      <div className="edition-intro">
        <h1>
          New on Shipyard<span>.</span>
        </h1>
        <p>A launch directory for discovering new apps and tools.</p>
      </div>
      <div className="edition-feed">{children}</div>
      {sponsors}
    </div>
  )
}
