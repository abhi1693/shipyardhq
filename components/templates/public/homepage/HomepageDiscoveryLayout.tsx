import { Suspense } from "react"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import Link from "next/link"
import { FileText, Search, Share2 } from "lucide-react"
import { HOME_PATH, TOOLS_PATH, toolPath } from "@/lib/routes"
import { CategoryNavSkeleton } from "../CategoryNavSkeleton"
import { DiscoverySidebar } from "../DiscoverySidebar"

const launchTools = [
  {
    slug: "product-description-seo-grader",
    label: "Check your description",
    Icon: FileText,
  },
  { slug: "startup-keyword-generator", label: "Find keywords", Icon: Search },
  {
    slug: "open-graph-social-preview-generator",
    label: "Preview social shares",
    Icon: Share2,
  },
] as const

function LaunchTools() {
  return (
    <nav className="edition-tools" aria-labelledby="launch-tools-title">
      <h2 id="launch-tools-title">Launch tools</h2>
      <Link href={TOOLS_PATH} className="edition-sidebar-archive-link">
        All free tools
      </Link>
      <ul>
        {launchTools.map(({ slug, label, Icon }) => (
          <li key={slug}>
            <Link href={toolPath(slug)} prefetch={false}>
              <Icon size={16} aria-hidden />
              {label}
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
  hero,
  highlights,
}: {
  categories: React.ReactNode
  children: React.ReactNode
  hero?: React.ReactNode
  highlights?: React.ReactNode
  sponsors: React.ReactNode
}) {
  return (
    <div className="edition-shell" data-homepage-discovery>
      {hero}
      <div className="edition-content">
        <div className="edition-feed">
          {sponsors}
          <p className="edition-keyword-shortcut">
            Planning a launch?{" "}
            <Link href={toolPath("startup-keyword-generator")} prefetch={false}>
              Find keywords
            </Link>
          </p>
          {children}
        </div>
        <aside className="edition-right" aria-label="More to discover">
          <LaunchTools />
          <div className="edition-carbon" data-public-ad-slot>
            <CarbonAd
              pathname={HOME_PATH}
              variant="cover"
              placeholderTimeoutMs={1500}
            />
          </div>
          {highlights}
        </aside>
        <DiscoverySidebar activePath={HOME_PATH}>
          <Suspense fallback={<CategoryNavSkeleton count={18} />}>
            {categories}
          </Suspense>
        </DiscoverySidebar>
      </div>
    </div>
  )
}
