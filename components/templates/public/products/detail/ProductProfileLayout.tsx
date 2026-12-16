import { Skeleton, SkeletonLine } from "@/components/atoms/skeleton"
import type { ReactNode } from "react"
import Link from "next/link"
import {
  AudioLines,
  ChartNoAxesColumn,
  Code,
  Folder,
  House,
  LayoutGrid,
  ListChecks,
  Sparkles,
  Users,
} from "lucide-react"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import {
  BROWSE_PATH,
  GUIDES_PATH,
  HOME_PATH,
  LEADERBOARD_PATH,
  USERS_PATH,
  categoryPath,
} from "@/lib/routes"

const navigation = [
  { label: "New on Shipyard", href: HOME_PATH, icon: House },
  { label: "Browse products", href: BROWSE_PATH, icon: LayoutGrid },
  { label: "Leaderboard", href: LEADERBOARD_PATH, icon: ChartNoAxesColumn },
  { label: "Makers", href: USERS_PATH, icon: Users },
]
const shortcuts = [
  { name: "Video & Audio", slug: "video-and-audio", icon: AudioLines },
  { name: "Developer Tools", slug: "developer-tools", icon: Code },
  { name: "Productivity", slug: "productivity", icon: ListChecks },
  {
    name: "AI & Machine Learning",
    slug: "ai-and-machine-learning",
    icon: Sparkles,
  },
]

export function ProductProfileLayout({
  name,
  category,
  pathname,
  loading = false,
  children,
}: {
  name?: string
  category?: { slug: string; name: string } | null
  pathname?: string
  loading?: boolean
  children: ReactNode
}) {
  const categories =
    category && !shortcuts.some((item) => item.slug === category.slug)
      ? [{ ...category, icon: Folder }, ...shortcuts]
      : shortcuts
  return (
    <div className="product-profile" data-public-layout>
      <aside className="profile-directory">
        <nav
          aria-label="Directory navigation"
          className="profile-directory-links"
        >
          {navigation.map(({ label, href, icon: Icon }) => (
            <Link
              href={href}
              key={href}
              className={href === BROWSE_PATH ? "selected" : undefined}
            >
              <Icon aria-hidden />
              {label}
            </Link>
          ))}
          <h2>Categories</h2>
          {loading ? (
            <div aria-hidden="true">
              {shortcuts.map(({ slug }) => (
                <div
                  key={slug}
                  className="flex min-h-[37px] items-center gap-[11px] px-2.5 text-[13px]"
                >
                  <Skeleton className="size-[17px] shrink-0" />
                  <SkeletonLine className="w-2/3" />
                </div>
              ))}
            </div>
          ) : (
            categories.map(({ slug, name: label, icon: Icon }) => (
              <Link
                key={slug}
                href={categoryPath(slug)}
                className={category?.slug === slug ? "current" : undefined}
              >
                <Icon aria-hidden />
                {label}
              </Link>
            ))
          )}
        </nav>
        {pathname && (
          <div className="profile-carbon" data-public-ad-slot>
            <CarbonAd pathname={pathname} />
          </div>
        )}
      </aside>
      <div className="profile-work">
        <nav aria-label="Breadcrumb" className="profile-crumbs">
          <Link href={BROWSE_PATH}>Browse</Link>
          {loading && <SkeletonLine className="w-48" />}
          {category && (
            <>
              <span aria-hidden>/</span>
              <Link href={categoryPath(category.slug)}>{category.name}</Link>
            </>
          )}
          {name && (
            <>
              <span aria-hidden>/</span>
              <strong aria-current="page">{name}</strong>
            </>
          )}
        </nav>
        <main className="profile-content">{children}</main>
        {!loading && (
          <footer className="profile-footer">
            <span>Shipyard HQ</span>
            <Link href={GUIDES_PATH}>Founder guides</Link>
            <Link href="/about">About</Link>
          </footer>
        )}
      </div>
    </div>
  )
}
