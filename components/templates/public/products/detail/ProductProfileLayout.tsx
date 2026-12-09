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
import { SiteSearchButton } from "@/components/molecules/SiteSearch"
import { BrandWordmark } from "@/components/molecules/BrandWordmark"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import PublicMobileMenu from "@/components/layout/headers/public-mobile-menu"
import {
  BROWSE_PATH,
  GUIDES_PATH,
  HOME_PATH,
  LEADERBOARD_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  PRICING_PATH,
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
  children,
}: {
  name?: string
  category?: { slug: string; name: string } | null
  pathname?: string
  children: ReactNode
}) {
  const categories =
    category && !shortcuts.some((item) => item.slug === category.slug)
      ? [{ ...category, icon: Folder }, ...shortcuts]
      : shortcuts
  return (
    <div className="product-profile" data-public-layout>
      <aside className="profile-directory">
        <div className="profile-brand">
          <BrandWordmark />
        </div>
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
          {categories.map(({ slug, name: label, icon: Icon }) => (
            <Link
              key={slug}
              href={categoryPath(slug)}
              className={category?.slug === slug ? "current" : undefined}
            >
              <Icon aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
        {pathname && (
          <div className="profile-carbon" data-public-ad-slot>
            <CarbonAd pathname={pathname} />
          </div>
        )}
      </aside>
      <div className="profile-work">
        <header className="profile-top">
          <div className="profile-mobile-brand">
            <BrandWordmark compact />
          </div>
          <nav aria-label="Breadcrumb" className="profile-crumbs">
            <Link href={BROWSE_PATH}>Browse</Link>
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
          <nav aria-label="Account" className="profile-account">
            <SiteSearchButton />
            <Link href={PRICING_PATH}>Pricing</Link>
            <Link href="/login" prefetch={false}>
              Log in
            </Link>
            <Link
              href={MEMBER_PRODUCTS_ADD_PATH}
              prefetch={false}
              className="profile-submit"
            >
              Submit product
            </Link>
          </nav>
          <div className="profile-menu">
            <PublicMobileMenu />
          </div>
        </header>
        <main className="profile-content">{children}</main>
        <footer className="profile-footer">
          <span>Shipyard HQ</span>
          <Link href={GUIDES_PATH}>Founder guides</Link>
          <Link href="/about">About</Link>
        </footer>
      </div>
    </div>
  )
}
