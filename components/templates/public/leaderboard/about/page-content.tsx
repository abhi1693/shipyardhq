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
    q: "How do I enter?",
    a: "Add a product and choose today or a future date. Your first launch is free. A scheduled listing stays private until its launch day.",
  },
  {
    q: "Can I launch the same product again?",
    a: "Yes. Buy a one-time relaunch from your product page and choose a later week. Each product can compete once per week. Every launch starts with zero points.",
  },
  {
    q: "Do paid placements improve my rank?",
    a: "No. Sponsorships give you more visibility. They don’t add points or enter your product in another week.",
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
          <p>
            Each launch competes from its launch day through Sunday, in UTC.
          </p>
        </header>
        <article className="ranking-body">
          <section id="rules" className="ranking-panel">
            <h2>How scores work</h2>
            <p>
              We count views, visits and upvotes during the launch week. Scores
              update after each UTC day ends. Launch on Monday to get the full
              week. The listing stays public after the competition ends.
            </p>
          </section>
          <section className="ranking-panel">
            <h2>Choosing a period</h2>
            <p>
              Weekly shows the competition. Daily shows that day’s activity for
              the week’s launches. Monthly shows each product’s strongest launch
              in the month. Use the archive to look back at earlier results.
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
            View this week’s rankings <ArrowRight size={16} />
          </Link>
          <Link
            className="ranking-guide-link"
            href={MEMBER_PRODUCTS_ADD_PATH}
            prefetch={false}
          >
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
