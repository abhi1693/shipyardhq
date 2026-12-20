import Link from "next/link"
import type { ReactNode } from "react"
import {
  ChartNoAxesCombined,
  LayoutGrid,
  BookOpen,
  List,
  Users,
  CircleX,
} from "lucide-react"
import { directoryPath } from "@/lib/directory-url"
import { CategoryIcon } from "@/components/molecules/CategoryIcons"
import {
  BROWSE_PATH,
  DIRECTORIES_PATH,
  HOME_PATH,
  LEADERBOARD_PATH,
  USERS_PATH,
  categoryPath,
} from "@/lib/routes"

const links = [
  { label: "This week", href: HOME_PATH, icon: List },
  { label: "Browse products", href: BROWSE_PATH, icon: LayoutGrid },
  { label: "Leaderboard", href: LEADERBOARD_PATH, icon: ChartNoAxesCombined },
  { label: "Makers", href: USERS_PATH, icon: Users },
  { label: "Directories", href: DIRECTORIES_PATH, icon: BookOpen },
]

export function DiscoverySidebar({
  activePath,
  children,
  className = "",
  label = "Discovery sidebar",
}: {
  activePath: string
  children: ReactNode
  className?: string
  label?: string
}) {
  return (
    <aside className={`edition-left ${className}`.trim()} aria-label={label}>
      <nav aria-label="Discovery" className="edition-discovery-nav">
        <h2>Explore</h2>
        {links.map(({ label, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={href === activePath ? "page" : undefined}
          >
            <span aria-hidden="true" className="edition-nav-icon">
              <Icon size={16} />
            </span>
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </aside>
  )
}

export function EditionCategoryNav({
  categories,
  filterPath,
  filterQuery,
  selectedCategory,
}: {
  filterQuery?: string
  filterPath?: string
  selectedCategory?: string | null
  categories: { name: string; slug: string; icon: string }[]
}) {
  if (!categories.length) return null
  return (
    <nav aria-label="Discover by category" className="edition-category-nav">
      <h2>Discover by category</h2>
      <ul>
        {filterPath && selectedCategory && (
          <li>
            <Link
              href={directoryPath(filterPath, { query: filterQuery })}
              prefetch={false}
              scroll={false}
            >
              <span className="edition-nav-icon" aria-hidden="true">
                <CircleX size={16} />
              </span>
              All categories
            </Link>
          </li>
        )}
        {categories.map((category) => (
          <li key={category.slug}>
            <Link
              href={
                filterPath
                  ? directoryPath(filterPath, {
                      category: category.slug,
                      query: filterQuery,
                    })
                  : categoryPath(category.slug)
              }
              prefetch={false}
              scroll={filterPath ? false : undefined}
              aria-current={
                category.slug === selectedCategory ? "true" : undefined
              }
            >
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
