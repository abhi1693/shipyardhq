// @vitest-environment node
import { readFileSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import {
  seedSubmissionDirectories,
  submissionDirectorySeed,
} from "@/prisma/seed.submission-directories"
import type { PrismaClient } from "@/lib/vendor/prisma/client"
import { afterAll, beforeAll, expect, it, vi } from "vitest"
import {
  currentRating,
  hasFreeRoute,
  noLinkRequired,
  summarizeDirectory,
  type Directory,
  type Measurement,
} from "@/lib/directories/catalog"
import {
  getCollections,
  getListing,
  getGuide,
} from "@/lib/directories/collections"
import { editorialDirectory } from "@/lib/directories/editorial"
import {
  articleReferences,
  articleText,
  linkArticle,
  readGuideFile,
  validArticle,
} from "@/lib/directories/article"
import { collectionReadings } from "@/lib/directories/collectionReadings"
import {
  filterDirectories,
  readFilters,
  ratingBands,
  inBand,
} from "@/lib/directories/filter"
import { submissionMarkdown } from "@/lib/directories/markdown"
import { guideDescription, guideFacts } from "@/lib/directories/content"
import { directoryPageMetadata, submissionArticle } from "@/lib/directories/seo"
import { directoryCollectionPath, directoryPath } from "@/lib/routes"

const db = new PGlite()
let directories: Directory[]
const initialDate = Date.parse("2026-12-17T12:00:00Z")
const day = 86_400_000

beforeAll(async () => {
  await db.exec(
    `CREATE TYPE "ProductType" AS ENUM ('saas','browser_extension','mobile_app','desktop_app','api','open_source','other');`,
  )
  await db.exec(
    readFileSync(
      "prisma/migrations/20261217000300_submission_directory_schema/migration.sql",
      "utf8",
    ),
  )
  expect(
    (await db.query('SELECT * FROM "SubmissionDirectory"')).rows,
  ).toHaveLength(0)
  expect(
    (await db.query('SELECT * FROM "SubmissionDirectoryRating"')).rows,
  ).toHaveLength(0)
  const { guides, ratings } = submissionDirectorySeed(new Date(initialDate))
  await db.query(
    `INSERT INTO "SubmissionDirectory"
      SELECT * FROM jsonb_populate_recordset(NULL::"SubmissionDirectory", $1::jsonb)`,
    [JSON.stringify(guides)],
  )
  await db.query(
    `INSERT INTO "SubmissionDirectoryRating"
      SELECT * FROM jsonb_populate_recordset(NULL::"SubmissionDirectoryRating", $1::jsonb)`,
    [JSON.stringify(ratings)],
  )
  const { rows } = await db.query<
    Directory & Measurement & { types: Directory["productTypes"] }
  >(`
 SELECT d.*, d."productTypes"::text[] AS types, r."rating", r."measuredOn", r."version"
 FROM "SubmissionDirectory" d JOIN "SubmissionDirectoryRating" r ON r."directorySlug"=d."slug"
 WHERE d.status='published' ORDER BY d.slug`)
  directories = rows.map(({ rating, measuredOn, version, ...d }) => {
    const latest = { rating, measuredOn, version }
    return {
      ...d,
      productTypes: d.types,
      ratings: [latest],
      ...currentRating(latest, initialDate),
    }
  })
}, 30000)

afterAll(async () => db.close())

it("seeds reviewed, publishable guides with portable R2 logo keys, unique hosts and real rating records", () => {
  expect(directories).toHaveLength(36)
  expect(new Set(directories.map((d) => d.domain)).size).toBe(
    directories.length,
  )
  vi.setSystemTime(initialDate)
  try {
    for (const directory of directories) {
      const result = editorialDirectory.safeParse(directory)
      expect(result.success, directory.slug + " " + result.error?.message).toBe(
        true,
      )
      expect(directory.verifiedAt).toBeInstanceOf(Date)
      expect(directory.logo).toMatch(/^directories\/logos\/[a-f0-9]{64}\.webp$/)
      expect(directory.rating).toBeGreaterThanOrEqual(0)
      expect(directory.rating).toBeLessThanOrEqual(100)
      expect(directory.ratings[0].version).toBe("dr3")
      expect(directory.steps.length).toBeGreaterThan(1)
    }
  } finally {
    vi.useRealTimers()
  }
})

it("seeds only new entries and associates initial measurements only with inserted slugs", async () => {
  const createGuides = vi
    .fn()
    .mockResolvedValueOnce([{ slug: "shipyard-hq" }])
    .mockResolvedValueOnce([])
  const createRatings = vi.fn()
  const tx = {
    $executeRaw: vi.fn(),
    submissionDirectory: { createManyAndReturn: createGuides },
    submissionDirectoryRating: { createMany: createRatings },
  }
  const client = {
    $transaction: (run: (session: typeof tx) => Promise<number>) => run(tx),
  } as unknown as PrismaClient
  expect(await seedSubmissionDirectories(client)).toBe(1)
  expect(createGuides).toHaveBeenCalledWith(
    expect.objectContaining({ skipDuplicates: true, select: { slug: true } }),
  )
  expect(createRatings).toHaveBeenCalledWith({
    data: [
      {
        directorySlug: "shipyard-hq",
        rating: 37,
        version: "dr3",
        measuredOn: new Date("2026-12-17T00:00:00Z"),
      },
    ],
  })
  expect(await seedSubmissionDirectories(client)).toBe(0)
  expect(createRatings).toHaveBeenCalledTimes(1)
})

it("publishes distinct editorial pages with live references and a single headline", () => {
  const headings = new Set<string>()
  const paragraphs = new Set<string>()
  for (const item of directories) {
    expect(item.headline, item.slug).toBeTruthy()
    expect(item.article, item.slug).toBeTruthy()
    expect(item.searchDescription, item.slug).not.toBe(item.summary)
    expect(headings.has(item.headline!), item.slug).toBe(false)
    headings.add(item.headline!)
    for (const paragraph of item.article!.split("\n\n")) {
      expect(paragraphs.has(paragraph), item.slug).toBe(false)
      paragraphs.add(paragraph)
    }
    for (const slug of articleReferences(item.article!)) {
      expect(
        directories.some((d) => d.slug === slug),
        slug,
      ).toBe(true)
    }
    const { article } = submissionArticle(item)
    expect(article.headline).toBe(item.headline)
    expect(article.articleBody).toContain(articleText(item.article!))
    expect(submissionMarkdown(directoryPath(item.slug), directories)).toContain(
      "# " + item.headline,
    )
    expect(
      readGuideFile(
        "# " +
          item.headline +
          "\n\n" +
          item.searchDescription +
          "\n\n" +
          item.article,
      ),
    ).toEqual({
      headline: item.headline,
      searchDescription: item.searchDescription,
      article: item.article,
    })
  }
  expect(
    directories.find((item) => item.slug === "github-marketplace")
      ?.requirements[0],
  ).toMatch(/OAuth/)
  expect(linkArticle("Visit [App](/directories/example) today.", [])).toBe(
    "Visit App today.",
  )
})

it("publishes original comparisons with the same live links in HTML and Markdown", () => {
  const blocks = new Set(
    directories.flatMap((entry) => entry.article!.split("\n\n")),
  )
  const slugs = getCollections(directories.map(summarizeDirectory)).map(
    (c) => c.slug,
  )
  expect(new Set(Object.keys(collectionReadings))).toEqual(
    new Set(["catalog", ...slugs]),
  )
  for (const [key, source] of Object.entries(collectionReadings)) {
    const slug = key === "catalog" ? undefined : key
    const listing = getListing(directories, slug)!
    expect(validArticle(source), key).toBe(true)
    expect(listing.article, key).toBe(source)
    const markdown = submissionMarkdown(listing.path, directories)!
    for (const block of source.split("\n\n")) {
      expect(blocks.has(block), key).toBe(false)
      blocks.add(block)
      if (block.startsWith("## ")) expect(markdown).toContain(block)
    }
    for (const reference of articleReferences(source)) {
      expect(markdown).toContain(directoryPath(reference) + ")")
      const withoutReference = directories.filter((d) => d.slug !== reference)
      expect(getListing(withoutReference, slug)?.article ?? "").not.toContain(
        directoryPath(reference) + ")",
      )
    }
  }
})

it("keeps drafts editable and rejects unsafe or missing article content on publication", () => {
  const guide = directories.find((d) => d.slug === "devhunt")!
  const partial = {
    ...guide,
    article: null,
    headline: null,
    searchDescription: null,
  }
  expect(
    editorialDirectory.safeParse({ ...partial, status: "draft" }).success,
  ).toBe(true)
  expect(editorialDirectory.safeParse(partial).success).toBe(false)
  for (const text of [
    "[here](https://example.org)",
    "[self](/directories/devhunt)",
    "<script>alert(1)</script>",
    "# Duplicate H1",
    "![remote](https://example.org/a.png)",
  ]) {
    expect(
      editorialDirectory.safeParse({
        ...guide,
        article: "## Practical example\n\n" + text,
      }).success,
    ).toBe(false)
  }
})

it("enforces rating bounds, one daily measurement, normalized domain uniqueness and attribution in PostgreSQL", async () => {
  for (const sql of [
    `INSERT INTO "SubmissionDirectoryRating" VALUES ('devhunt','2026-12-18',101,'dr3')`,
    `INSERT INTO "SubmissionDirectoryRating" VALUES ('devhunt','2026-12-17',42,'dr3')`,
    `UPDATE "SubmissionDirectory" SET "domain"='www.devhunt.org' WHERE slug='betalist'`,
    `UPDATE "SubmissionDirectory" SET "linkSourceUrl"=NULL WHERE slug='aitoolnet'`,
    `UPDATE "SubmissionDirectory" SET pricing='paid' WHERE slug='aitoolnet'`,
    `UPDATE "SubmissionDirectory" SET logo='https://example.org/image.png' WHERE slug='devhunt'`,
    `UPDATE "SubmissionDirectory" SET cover='directories/covers/../fake.webp' WHERE slug='devhunt'`,
  ]) {
    await expect(db.exec(sql)).rejects.toThrow(/constraint|duplicate key/)
  }
})

it("distinguishes an example link from a free-plan commitment", () => {
  const root = getListing(directories)!
  const free = getListing(directories, "free")!
  expect(free.items.every(hasFreeRoute)).toBe(true)
  expect(
    free.items.some((d) => ["betalist", "indie-hackers"].includes(d.slug)),
  ).toBe(false)
  const freeFollow = getListing(directories, "free-dofollow")!
  expect(freeFollow.items.map((d) => d.slug).sort()).toEqual([
    "aitoolnet",
    "product-watch",
    "shipyard-hq",
    "turbo0",
  ])
  expect(freeFollow.items.every((d) => d.linkEvidence === "free_plan")).toBe(
    true,
  )
  expect(
    getListing(directories, "dofollow")!.items.some(
      (d) => d.slug === "github-marketplace",
    ),
  ).toBe(true)
  expect(
    getListing(directories, "no-backlink")!.items.every(
      (d) => noLinkRequired(d) && hasFreeRoute(d),
    ),
  ).toBe(true)
  expect(root.items[0]).not.toHaveProperty("steps")
  expect(root.items[0]).not.toHaveProperty("ratings")
  expect(root.items.slice(0, free.items.length).every(hasFreeRoute)).toBe(true)
  expect(getListing(directories, "missing")).toBeNull()
  expect(getGuide(directories, "missing")).toBeNull()
  expect(getCollections([])).toEqual([])
})

it("links every guide to live, relevant collections and excludes itself from recommendations", () => {
  const collections = getCollections(directories.map(summarizeDirectory))
  for (const d of directories) {
    const guide = getGuide(directories, d.slug)!
    expect(
      guide.links.some((l) => l.slug === guide.categorySlug),
      d.name,
    ).toBe(true)
    expect(guide.similar).toHaveLength(3)
    expect(guide.similar.some((s) => s.slug === d.slug)).toBe(false)
    for (const link of guide.links) {
      expect(
        collections
          .find((c) => c.slug === link.slug)
          ?.items.some((i) => i.slug === d.slug),
      ).toBe(true)
    }
  }
})

it("filters by searchable audience, free options, product types, links, method and minimum rating", () => {
  const items = directories.map(summarizeDirectory)
  const select = (query: string) =>
    filterDirectories(items, readFilters(new URLSearchParams(query)))
  expect(
    select(
      "q=+fuTURE+&audience=ai_tools&cost=free&backlink=no&method=form&minDr=70",
    ).map((i) => i.slug),
  ).toEqual(["future-tools"])
  expect(select("type=browser-extension").map((i) => i.slug)).toContain(
    "firefox-addons",
  )
  expect(
    select("type=mobile-app").every((i) =>
      i.productTypes.includes("mobile_app"),
    ),
  ).toBe(true)
  expect(select("sort=dr&minDr=90&link=dofollow")[0].slug).toBe(
    "github-marketplace",
  )
  expect(select("q=developer-tools").length).toBeGreaterThan(0)
  expect(select("cost=basic").every((i) => i.pricing === "free")).toBe(true)
  expect(select("q=not-found-anywhere")).toEqual([])
  expect(select("band=30&minDr=90")).toEqual(select("band=30"))
  expect(
    select(
      "method=constructor&sort=toString&link=__proto__&audience=x&cost=bogus&minDr=abc",
    ),
  ).toHaveLength(items.length)
})

it("handles zero, stale, missing and expired DR values and all chart boundaries", () => {
  const latest = {
    measuredOn: new Date("2026-12-17"),
    rating: 0,
    version: "dr3",
  }
  expect(currentRating(undefined, initialDate)).toEqual({
    rating: null,
    stale: false,
  })
  expect(currentRating(latest, initialDate + 14 * day)).toEqual({
    rating: 0,
    stale: false,
  })
  expect(currentRating(latest, initialDate + 15 * day)).toEqual({
    rating: 0,
    stale: true,
  })
  expect(currentRating(latest, initialDate + 30 * day)).toEqual({
    rating: 0,
    stale: true,
  })
  expect(currentRating(latest, initialDate + 31 * day)).toEqual({
    rating: null,
    stale: false,
  })
  const items = [null, 0, 9.9, 10, 80, 100].map((rating) => ({
    ...summarizeDirectory(directories[0]),
    rating,
  }))
  expect(filterDirectories(items, { sort: "dr" }).map((i) => i.rating)).toEqual(
    [100, 80, 10, 9.9, 0, null],
  )
  for (const item of items) {
    expect(ratingBands.filter((b) => inBand(item.rating, b))).toHaveLength(
      item.rating === null ? 0 : 1,
    )
  }
  expect(
    filterDirectories(items, readFilters(new URLSearchParams("band=0"))),
  ).toHaveLength(2)
})

it("rejects unsafe URLs, missing steps, invalid editorial dates and unsupported free-plan claims", () => {
  const guide = directories.find((d) => d.slug === "aitoolnet")!
  for (const patch of [
    { submissionUrl: "javascript:alert(1)" },
    { submissionUrl: "https://me:password@bad.example/" },
    { sourceUrl: "https://localhost/" },
    { domain: "host.com/path" },
    { steps: [] },
    { requirements: [""] },
    { slug: "collections" },
    { logo: "/directories/../logo.png" },
    { verifiedAt: "2099-01-01" },
    { verifiedAt: "2026-11-31" },
    { linkSourceUrl: null },
    { linkEvidence: "unknown" },
    { pricing: "paid" },
  ]) {
    expect(editorialDirectory.safeParse({ ...guide, ...patch }).success).toBe(
      false,
    )
  }
})

it("connects every article, canonical URL, image, sources and ordered submission steps", () => {
  const descriptions = new Set<string>()
  for (const d of directories) {
    const path = directoryPath(d.slug)
    const description = guideDescription(d)
    const { article, instructions } = submissionArticle(d)
    const metadata = directoryPageMetadata(
      article.headline,
      description,
      path,
      d,
    )
    expect(description.length).toBeLessThanOrEqual(160)
    expect(description).not.toMatch(/\.\.\.$/)
    descriptions.add(description)
    expect(metadata.alternates).toMatchObject({
      canonical: path,
      types: { "text/markdown": path + ".md" },
    })
    expect(metadata.openGraph).toMatchObject({
      type: "article",
      images: [{ url: article.image, width: 1200, height: 630 }],
      publishedTime: d.publishedAt?.toISOString(),
      modifiedTime: d.updatedAt.toISOString(),
    })
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      images: metadata.openGraph?.images,
    })
    if (d.slug === "shipyard-hq") {
      expect(metadata.title).toEqual({
        absolute: "How to submit to Shipyard HQ",
      })
    }
    expect(article.description).toEqual(description)
    expect(article.citation[0].url).toBe(d.sourceUrl)
    expect(article.author).toEqual(instructions.author)
    expect(article.mainEntity["@id"]).toBe(instructions["@id"])
    expect(article.mainEntityOfPage["@id"]).toBe(article.url + "#webpage")
    expect(article.datePublished).toBe(d.publishedAt?.toISOString())
    expect(article.dateModified).toBe(d.updatedAt.toISOString())
    for (const { answer } of guideFacts(d))
      expect(article.articleBody).toContain(answer)
    expect(instructions.step).toEqual(
      d.steps.map((text, index) => ({
        "@type": "HowToStep",
        text,
        position: index + 1,
        url: article.url + "#step-" + (index + 1),
      })),
    )
  }
  expect(descriptions.size).toBe(directories.length)
})

it("renders the same canonical catalog, guides and collection links in Markdown with no bulk rating export", () => {
  const list = submissionMarkdown("/directories", directories)!
  expect(list).toContain("Canonical: http://localhost:3000/directories")
  expect(list).not.toContain("Domain Rating by")
  for (const d of directories) {
    const path = directoryPath(d.slug)
    const markdown = submissionMarkdown(path, directories)!
    expect(list).toContain(path + ")")
    expect(markdown).toContain(d.sourceUrl)
    expect(markdown).toContain(d.steps[0])
    expect(markdown).toContain("Domain Rating by [Ahrefs](https://ahrefs.com/)")
  }
  for (const c of getCollections(directories.map(summarizeDirectory))) {
    const path = directoryCollectionPath(c.slug)
    expect(submissionMarkdown(path, directories)).toContain(c.title)
  }
  expect(submissionMarkdown("/directories/missing", directories)).toBeNull()
  expect(
    submissionMarkdown("/directories/collections/free/extra", directories),
  ).toBeNull()
})
