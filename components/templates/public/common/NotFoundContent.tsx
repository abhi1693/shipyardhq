import Link from "next/link"
import { BookOpen, ChartNoAxesColumn, Trophy } from "lucide-react"
import {
  ANALYTICS_PATH,
  BROWSE_PATH,
  GUIDES_PATH,
  LEADERBOARD_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
} from "@/lib/routes"
import "@/app/not-found.css"

const destinations = [
  { label: "Product rankings", href: LEADERBOARD_PATH, icon: Trophy },
  { label: "Founder guides", href: GUIDES_PATH, icon: BookOpen },
  { label: "Site analytics", href: ANALYTICS_PATH, icon: ChartNoAxesColumn },
]

export default function NotFoundContent() {
  return (
    <div className="missing-page">
      <section className="missing-content">
        <div>
          <p className="missing-code">404</p>
          <h1>Page not found</h1>
          <p className="missing-copy">
            This link may have changed. Browse the directory to find a product
            by name, category, or platform.
          </p>
          <div className="missing-actions">
            <Link className="missing-primary" href={BROWSE_PATH}>
              Browse products
            </Link>
            <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
              Submit your product
            </Link>
          </div>
        </div>
        <nav className="missing-nav" aria-label="Explore Shipyard">
          {destinations.map(({ label, href, icon: Icon }) => (
            <Link href={href} key={href}>
              <Icon size={20} aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      </section>
    </div>
  )
}
