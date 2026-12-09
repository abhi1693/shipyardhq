import Link from "next/link"
import { Suspense } from "react"
import { ChartNoAxesCombined, LayoutGrid, List } from "lucide-react"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { CategoryIcon } from "@/components/molecules/CategoryIcons"
import {
  BROWSE_PATH,
  HOME_PATH,
  LEADERBOARD_PATH,
  categoryPath,
} from "@/lib/routes"

const links = [
  { label: "This week", href: HOME_PATH, icon: List },
  { label: "Browse products", href: BROWSE_PATH, icon: LayoutGrid },
  { label: "Leaderboard", href: LEADERBOARD_PATH, icon: ChartNoAxesCombined },
]

export function EditionCategoryNav({
  categories,
}: {
  categories: { name: string; slug: string; icon: string }[]
}) {
  if (!categories.length) return null
  return (
    <nav aria-label="Discover by category" className="edition-category-nav">
      <h2>Discover by category</h2>
      <ul>
        {categories.map((category) => (
          <li key={category.slug}>
            <Link href={categoryPath(category.slug)} prefetch={false}>
              <span aria-hidden="true" className="edition-nav-icon">
                <CategoryIcon
                  icon={category.icon}
                  size={16}
                  fallback={<LayoutGrid size={16} />}
                />
              </span>
              {category.name}
            </Link>
          </li>
        ))}
      </ul>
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
      <aside className="edition-left" aria-label="Discovery sidebar">
        <nav aria-label="Discovery">
          <h2>Explore</h2>
          {links.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href}>
              <span aria-hidden="true" className="edition-nav-icon">
                <Icon size={16} />
              </span>
              {label}
            </Link>
          ))}
        </nav>
        <Suspense fallback={null}>{categories}</Suspense>
      </aside>
      <div className="edition-opening">
        <div className="edition-first-screen">
          {hero}
          {sponsors}
        </div>
        {sponsorOverflow}
      </div>
      <div className="edition-feed">{children}</div>
      <aside className="edition-right" aria-label="More to discover">
        {highlights}
        <div className="edition-carbon" data-public-ad-slot>
          <CarbonAd pathname={HOME_PATH} variant="standard" />
        </div>
      </aside>
    </div>
  )
}
