import { Disclosure } from "@/components/atoms/disclosure"
import Link from "next/link"
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react"
import {
  LEADERBOARD_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  PRICING_PATH,
} from "@/lib/routes"
export const LEADERBOARD_FAQ = [
  {
    q: "How do I enter my product?",
    a: "Use the Ship Product flow to submit a published product with a live URL. Once approved, your product is eligible to appear in the rankings.",
  },
  {
    q: "Can I lose my ranking?",
    a: "Yes. Rankings update as the month progresses, so products can move down if their momentum slows or if another launch attracts more interest.",
  },
  {
    q: "What do top-ranked products receive?",
    a: "Top products receive leaderboard recognition, permanent badges, and eligibility for featured Shipyard placements and community callouts.",
  },
]

export function LeaderboardGuidePageContent() {
  return (
    <div className="ranking-page">
      <div className="ranking-shell ranking-guide">
        <header className="ranking-header">
          <Link className="ranking-back" href={LEADERBOARD_PATH}>
            <ArrowLeft size={15} aria-hidden /> Leaderboard
          </Link>
          <div className="ranking-heading">
            <span className="ranking-icon">
              <BookOpen size={24} aria-hidden />
            </span>
            <h1>
              How rankings work<span>.</span>
            </h1>
          </div>
          <p>See where products stand today, this week, or this month.</p>
        </header>
        <article className="ranking-body">
          <section id="rules" className="ranking-panel">
            <h2>Reading the leaderboard</h2>
            <p>
              Each number is a product’s position in the selected period. The
              product at #1 leads that list. Use the category filter to see
              standings within a category.
            </p>
          </section>
          <section className="ranking-panel">
            <h2>Choosing a period</h2>
            <p>
              The leaderboard opens on today’s date in UTC. Choose Weekly or
              Monthly to see a longer period, or use the archive to look up an
              earlier date.
            </p>
          </section>
          <section className="ranking-panel">
            <h2>Frequently asked questions</h2>
            {LEADERBOARD_FAQ.map((item) => (
              <Disclosure key={item.q} summary={item.q}>
                <p>{item.a}</p>
              </Disclosure>
            ))}
          </section>
        </article>
        <aside className="ranking-sidebar">
          <Link className="ranking-guide-link" href={LEADERBOARD_PATH}>
            View today’s rankings <ArrowRight size={16} />
          </Link>
          <Link className="ranking-guide-link" href={MEMBER_PRODUCTS_ADD_PATH}>
            Submit a product <ArrowRight size={16} />
          </Link>
          <Link className="ranking-guide-link" href={PRICING_PATH}>
            Explore paid placements <ArrowRight size={16} />
          </Link>
        </aside>
      </div>
    </div>
  )
}
