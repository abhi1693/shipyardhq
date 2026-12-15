import "server-only"

import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import {
  LISTINGS_PER_PAGE,
  type listingFilters,
} from "@/lib/products/member-list"

type PageIndex = {
  items: { id: string; working: boolean }[]
  published: number
  drafts: number
  archived: number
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
      payload->>'websiteUrl',NULL,"createdAt","updatedAt"
    FROM "ProductDraft" WHERE "userId"=${userId} AND mode='member'`
  const [index] = await prisma.$queryRaw<PageIndex[]>`
    WITH inventory AS (
      SELECT id,false AS working,status::text AS status,name,"websiteUrl" AS website,slug,"createdAt","updatedAt"
      FROM "Product" WHERE "userId"=${userId} ${planId ? Prisma.sql`AND status!='archived'` : Prisma.empty}
      ${working}
    ), matches AS (
      SELECT * FROM inventory ${search}
    ), visible AS (
      SELECT id,working FROM matches
      ${status ? Prisma.sql`WHERE status=${status}` : Prisma.empty}
      ORDER BY ${order},id DESC,working DESC
      LIMIT ${LISTINGS_PER_PAGE} OFFSET ${(page - 1) * LISTINGS_PER_PAGE}
    )
    SELECT count(*) FILTER (WHERE status='published')::int AS published,
      count(*) FILTER (WHERE status='draft')::int AS drafts,
      count(*) FILTER (WHERE status='archived')::int AS archived,
      coalesce((SELECT json_agg(visible) FROM visible),'[]') AS items
    FROM matches`
  return index
}
