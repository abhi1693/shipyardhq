// @vitest-environment node
import { PGlite } from "@electric-sql/pglite"
import { afterAll, beforeAll, expect, it, vi } from "vitest"
import { Prisma } from "@/lib/vendor/prisma/client"
import { listingFilters } from "@/lib/products/member-list"
import { memberProductIndex } from "@/lib/server/memberProductList"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/prisma", () => ({
  default: {
    async $queryRaw(
      parts: TemplateStringsArray,
      ...values: Prisma.Sql["values"]
    ) {
      const sql = Prisma.sql(parts, ...values)
      return (await db.query(sql.text, sql.values)).rows
    },
  },
}))

// Run the inventory SQL against PostgreSQL without requiring a configured app database.
const db = new PGlite()
beforeAll(async () => {
  await db.exec(`
    CREATE TABLE "Product" (id text, "userId" text, status text, name text,
      "websiteUrl" text, slug text, "createdAt" timestamp, "updatedAt" timestamp);
    CREATE TABLE "ProductLaunch" (id text, "productId" text, state text, "launchDate" date);
    CREATE TABLE "ProductDraft" (id text, "userId" text, mode text, payload jsonb,
      "createdAt" timestamp, "updatedAt" timestamp);
    INSERT INTO "Product" (id, "userId", status, name) VALUES
      ('live', 'owner', 'published', 'Calendar'),
      ('normal', 'owner', 'published', 'Task list'),
      ('first', 'owner', 'draft', 'Calendar Plus'),
      ('draft', 'owner', 'draft', 'Planner'),
      ('old', 'owner', 'archived', 'Retired'),
      ('other', 'another', 'published', 'External');
    INSERT INTO "ProductLaunch" VALUES
      ('a', 'live', 'launched', '2026-12-15'),
      ('b', 'live', 'scheduled', '2026-12-19'),
      ('c', 'normal', 'credit', '2026-12-19'),
      ('d', 'first', 'scheduled', '2026-12-18'),
      ('e', 'draft', 'awaiting_payment', '2026-12-18'),
      ('f', 'old', 'scheduled', '2026-12-18'),
      ('g', 'other', 'scheduled', '2026-12-18');
    INSERT INTO "ProductDraft" (id, "userId", mode, payload)
      VALUES ('working', 'owner', 'member', '{"name":"Notebook"}');
  `)
}, 15000)
afterAll(async () => {
  await db.close()
})

const inventory = (status?: string, q?: string) =>
  memberProductIndex("owner", listingFilters({ status, q }))

it("includes live relaunches and first launches in Scheduled while counting each listing once in All", async () => {
  const all = await inventory()
  expect(all).toMatchObject({
    all: 6,
    scheduled: 2,
    published: 2,
    draft: 2,
    archived: 1,
  })
  expect(new Set(all.items.map((i) => i.id)).size).toBe(6)
  const scheduled = await inventory("scheduled")
  expect(scheduled.items).toEqual([
    { id: "live", working: false, launchDate: "2026-12-19" },
    { id: "first", working: false, launchDate: "2026-12-18" },
  ])
  expect((await inventory("published")).items.map((i) => i.id)).toEqual([
    "normal",
    "live",
  ])
  expect((await inventory("draft")).items.map((i) => i.id)).toEqual([
    "working",
    "draft",
  ])
  expect((await inventory("archived")).items.map((i) => i.id)).toEqual(["old"])
})

it("counts the matches before applying the active view and keeps published relaunches eligible for promotion", async () => {
  const results = await inventory("scheduled", "cALendaR")
  expect(results).toMatchObject({
    all: 2,
    published: 1,
    scheduled: 2,
    draft: 0,
    archived: 0,
  })
  const promote = await memberProductIndex(
    "owner",
    listingFilters({ planId: "pro" }),
  )
  expect(promote.items.map((i) => i.id)).toEqual(["normal", "live", "draft"])
  expect(promote).toMatchObject({
    all: 3,
    published: 2,
    scheduled: 1,
    draft: 1,
    archived: 0,
  })
})

it("paginates scheduled relaunches before loading product details", async () => {
  await db.exec(`
    INSERT INTO "Product" (id, "userId", status, name)
      SELECT 'p' || i, 'batch', 'published', 'Tool ' || i FROM generate_series(1, 13) i;
    INSERT INTO "ProductLaunch"
      SELECT id, id, 'scheduled', '2026-12-20' FROM "Product" WHERE "userId" = 'batch';
  `)
  const [one, two] = await Promise.all(
    ["1", "2"].map((page) =>
      memberProductIndex(
        "batch",
        listingFilters({ status: "scheduled", page, sort: "az" }),
      ),
    ),
  )
  expect(one).toMatchObject({ all: 13, scheduled: 13, published: 13 })
  expect(two).toMatchObject({ all: 13, scheduled: 13, published: 13 })
  expect(one.items).toHaveLength(12)
  expect(two.items).toHaveLength(1)
  expect(new Set([...one.items, ...two.items].map((i) => i.id)).size).toBe(13)
})
