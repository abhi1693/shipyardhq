import Link from "next/link"
import { Suspense } from "react"
import { GuideCover } from "@/components/atoms/guide-cover"
import { listArticles } from "@/lib/blog/public"
import { getGuide } from "@/lib/guides/catalog"
import {
  categoryPath,
  guidePath,
  GUIDES_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  WHY_SHIPYARD_PATH,
} from "@/lib/routes"
import { getTaskCategories } from "@/lib/server/homepage/collections"

const tasks = [
  ["developer-tools", "Build and test an app"],
  ["apis-and-integrations", "Connect your services"],
  ["monitoring-and-observability", "Track outages and errors"],
  ["automation-and-workflow", "Automate repetitive work"],
  ["analytics", "Understand how people use your product"],
  ["customer-support", "Answer customer questions"],
] as const

export async function ProductTasks() {
  const categories = await getTaskCategories(tasks.map(([slug]) => slug))
  if (!categories.length) return null
  return (
    <section>
      <h2>Find tools by task</h2>
      <div className="reading-tasks">
        {tasks.map(([slug, label]) => {
          const category = categories.find((c) => c.slug === slug)
          return (
            category && (
              <Link key={slug} href={categoryPath(slug)} prefetch={false}>
                {label}
                <span>{category.name}</span>
              </Link>
            )
          )
        })}
      </div>
    </section>
  )
}

export async function MakerStories() {
  const articles = await listArticles(2)
  if (!articles.length) return null
  return (
    <section>
      <h2>In the makers’ words</h2>
      <div className="reading-stories">
        {articles.map((article) => (
          <Link key={article.id} prefetch={false} href={"/blog/" + article.id}>
            <span>Sponsored · {article.byline}</span>
            <h3>{article.title}</h3>
            <p>{article.summary}</p>
          </Link>
        ))}
      </div>
    </section>
  )
}

const picks = [
  [
    "product-launch-checklist",
    "Rehearse your product launch",
    "Walk through signup with a fresh account and catch the problems that could derail launch day.",
  ],
  [
    "product-demo-video",
    "Film a demo buyers can follow",
    "See how an $18 gap between an invoice and a bank statement becomes the opening scene of a product demo.",
  ],
  [
    "launch-analytics-plan",
    "Measure what happens after signup",
    "Follow a tutor from their first click to a booked lesson and see where new users drop off.",
  ],
] as const

const questions = [
  [
    "Can I list a product I’ve already launched elsewhere?",
    "Yes. You can bring an existing product to Shipyard. Tell visitors who it helps and what they can accomplish with it today.",
  ],
  [
    "What should I prepare for my listing?",
    "Have your product link, logo and a short description ready. Pick a screenshot that shows the result someone can get with your product.",
  ],
  [
    "Do I need to put a Shipyard badge on my site?",
    "No. You can publish your listing without adding a badge or linking back to Shipyard.",
  ],
  [
    "Does paying for promotion improve my ranking?",
    "No. Sponsorship buys a clearly marked placement. It has no effect on product rankings.",
  ],
]

export function HomepageReading({ hasProducts }: { hasProducts: boolean }) {
  return (
    <div className="home-reading">
      {hasProducts && (
        <>
          <Suspense fallback={null}>
            <ProductTasks />
          </Suspense>
          <Suspense fallback={null}>
            <MakerStories />
          </Suspense>
        </>
      )}
      <section>
        <header>
          <h2>From the founder’s playbook</h2>
          <Link prefetch={false} href={GUIDES_PATH}>
            All guides
          </Link>
        </header>
        <div className="reading-guides">
          {picks.map(([slug, title, summary]) => {
            const guide = getGuide(slug)
            return (
              guide && (
                <Link key={slug} prefetch={false} href={guidePath(slug)}>
                  {guide.cover && (
                    <GuideCover
                      src={guide.cover}
                      sizes="(max-width: 740px) 92vw, (max-width: 1320px) 30vw, 400px"
                    />
                  )}
                  <span>
                    {guide.eyebrow} · {guide.readingMinutes} min read
                  </span>
                  <h3>{title}</h3>
                  <p>{summary}</p>
                </Link>
              )
            )
          })}
        </div>
      </section>
      <div className="reading-launch">
        <div>
          <div>
            <h2>Why launch on Shipyard?</h2>
            <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
              List your product for free
            </Link>
          </div>
          <div>
            <h3>Launch once. Stay discoverable.</h3>
            <p>
              Your product gets a public page, a link to your website and a spot
              in the weekly launch feed. After launch week, people can still
              find it by category, platform and price.
            </p>
            <Link href={WHY_SHIPYARD_PATH} prefetch={false}>
              How Shipyard works
            </Link>
          </div>
        </div>
      </div>
      <section>
        <h2>Launching on Shipyard</h2>
        <dl>
          {questions.map(([q, a]) => (
            <div key={q}>
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
