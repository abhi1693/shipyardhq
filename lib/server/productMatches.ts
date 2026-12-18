import "server-only"
import { getRootDomain } from "@/lib/domain"
import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import { MAX_LISTING_CHOICES } from "@/lib/productWizard/constants"

type Category = { id: string; name: string }
type Alternative = Category & { websiteUrl: string; description: string }

// Keep both the database result and the model input independent of catalog size.
const CATEGORY_LIMIT = 40
const ALTERNATIVE_LIMIT = 10
const generic = new Set(
  "app apps software product platform tools tool website online service sign start free features pricing learn more your with from this that have into about".split(
    " ",
  ),
)

function searchTerms(text: string) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]{3,32}/gu) ?? []
  const counts = new Map<string, number>()
  for (const word of words) {
    if (!generic.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1)
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 32)
    .map(([word]) => word)
    .join(" | ")
}

export async function productMatches(
  text: string,
  site: string,
  db: Pick<typeof prisma, "$queryRaw"> = prisma,
) {
  const terms = searchTerms(text)
  const query = Prisma.sql`to_tsquery('english', ${terms})`
  const [categories, alternatives] = await Promise.all([
    db.$queryRaw<Category[]>`
      SELECT id, name FROM "Category"
      ORDER BY ts_rank(setweight(to_tsvector('english', name), 'A') ||
        to_tsvector('english', left(description, 500)), ${query}) DESC, name, id
      LIMIT ${CATEGORY_LIMIT}`,
    terms
      ? db.$queryRaw<Alternative[]>`
      SELECT id, name, "websiteUrl", left(description, 120) AS description
      FROM "AlternativeProduct"
      WHERE to_tsvector('english', name || ' ' || left(description, 500)) @@ ${query}
      ORDER BY ts_rank(setweight(to_tsvector('english', name), 'A') ||
        to_tsvector('english', left(description, 500)), ${query}) DESC, id
      LIMIT ${ALTERNATIVE_LIMIT + 1}`
      : [],
  ])
  return shortlist(categories, alternatives, site)
}

export function shortlist(
  categories: Category[],
  alternatives: Alternative[],
  site: string,
) {
  const domain = getRootDomain(site)
  const choices = categories
    .filter((c) => c.name.length <= 120)
    .slice(0, CATEGORY_LIMIT)
  const rivals = alternatives
    .filter((a) => getRootDomain(a.websiteUrl) !== domain)
    .slice(0, ALTERNATIVE_LIMIT)
  return {
    categories: choices,
    alternatives: rivals.map((a, i) => ({
      id: a.id,
      ref: `a${i + 1}`,
      name: a.name.slice(0, 70),
      description: a.description.slice(0, 120),
    })),
  }
}

export function resolveMatches(
  matches: ReturnType<typeof shortlist>,
  result: { categoryNames: string[]; alternativeIds: string[] },
  name: string,
) {
  const key = (value: string) => value.normalize("NFKC").trim().toLowerCase()
  const categories = new Map(matches.categories.map((c) => [key(c.name), c]))
  const rivals = new Map(
    matches.alternatives
      .filter((a) => key(a.name) !== key(name))
      .map((a) => [a.ref, a.id]),
  )
  const selected = [
    ...new Set(result.categoryNames.map((n) => categories.get(key(n)))),
  ]
    .filter((c) => c !== undefined)
    .slice(0, MAX_LISTING_CHOICES)
  return {
    categoryIds: selected.map((c) => c.id),
    categoryNames: selected.map((c) => c.name),
    alternativeIds: [
      ...new Set(result.alternativeIds.flatMap((ref) => rivals.get(ref) ?? [])),
    ].slice(0, MAX_LISTING_CHOICES),
  }
}
