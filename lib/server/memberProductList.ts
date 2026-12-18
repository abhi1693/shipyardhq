import "server-only"

import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import {
  LISTINGS_PER_PAGE,
  type listingFilters,
} from "@/lib/products/member-list"

type PageIndex = {
  items: { id: string; working: boolean; launchDate: string | null }[]
  all: number
  published: number
  scheduled: number
  draft: number
  archived: number
}

// Scheduled is a booking filter. A live product with a future date also
// belongs in Published. Use the same predicates for pagination and counts.
const views = {
  published: Prisma.sql`status = 'published'`,
  scheduled: Prisma.sql`"launchDate" IS NOT NULL`,
  draft: Prisma.sql`status = 'draft' AND "launchDate" IS NULL`,
  archived: Prisma.sql`status = 'archived'`,
}

// A working draft lives in ProductDraft until plan selection. Paginate the two
// collections together before loading any payloads, plans or related records.
export async function memberProductIndex(
  userId: string,
  { q, sort, status, page, planId }: ReturnType<typeof listingFilters>,
) {
  const order =
    sort === "az"
      ? Prisma.sql`lower(name) ASC`
      : sort === "updated"
        ? Prisma.sql`"updatedAt" DESC`
        : Prisma.sql`"createdAt" DESC`
  const search = q
    ? Prisma.sql`WHERE strpos(lower(name), lower(${q}))>0
    OR strpos(lower(website),lower(${q}))>0 OR strpos(lower(slug),lower(${q}))>0`
    : Prisma.empty
  const working = planId
    ? Prisma.empty
    : Prisma.sql`
    UNION ALL
    SELECT id,true,'draft',coalesce(nullif(trim(payload->>'name'),''),payload->>'websiteUrl','Untitled product'),
      payload->>'websiteUrl',NULL,"createdAt","updatedAt",NULL
    FROM "ProductDraft" WHERE "userId"=${userId} AND mode='member'`
  const [index] = await prisma.$queryRaw<PageIndex[]>`
    WITH inventory AS (
      SELECT p.id,false AS working,p.status::text AS status,
        p.name,p."websiteUrl" AS website,p.slug,p."createdAt",p."updatedAt",l."launchDate"
      FROM "Product" p LEFT JOIN "ProductLaunch" l
        ON l."productId" = p.id AND l.state = 'scheduled' AND p.status != 'archived'
      WHERE p."userId"=${userId}
        ${planId ? Prisma.sql`AND p.status!='archived' AND (p.status='published' OR l.id IS NULL)` : Prisma.empty}
      ${working}
    ), matches AS (
      SELECT * FROM inventory ${search}
    ), visible AS (
      SELECT id,working,"launchDate" FROM matches
      ${status ? Prisma.sql`WHERE ${views[status]}` : Prisma.empty}
      ORDER BY ${order},id DESC,working DESC
      LIMIT ${LISTINGS_PER_PAGE} OFFSET ${(page - 1) * LISTINGS_PER_PAGE}
    )
    SELECT count(*)::int AS "all",
      count(*) FILTER (WHERE ${views.published})::int AS published,
      count(*) FILTER (WHERE ${views.draft})::int AS draft,
      count(*) FILTER (WHERE ${views.scheduled})::int AS scheduled,
      count(*) FILTER (WHERE ${views.archived})::int AS archived,
      coalesce((SELECT json_agg(visible) FROM visible),'[]') AS items
    FROM matches`
  return index
}
