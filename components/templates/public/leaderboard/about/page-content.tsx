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
    a: "Yes. Choose today or a future date on your product page, then select a paid plan or sponsorship. Each purchase made through Relaunch covers one date.",
  },
  {
    q: "Do paid placements improve my rank?",
    a: "No. Sponsorships give you more visibility. They don’t add points.",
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
          <p>Only activity on your selected launch date counts, in UTC.</p>
        </header>
        <article className="ranking-body">
          <section id="rules" className="ranking-panel">
            <h2>How scores work</h2>
            <p>
              We count views and visits on the launch date, and upvotes from the
              moment you launch until midnight UTC. Scores update after the day
              ends. Your listing stays public.
            </p>
          </section>
          <section className="ranking-panel">
            <h2>Choosing a period</h2>
            <p>
              Daily shows launches on that date. Weekly and monthly standings
              use each product’s best launch day in the period. Scores from
              different days are never added together.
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
