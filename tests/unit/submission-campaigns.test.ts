// @vitest-environment node
import { readFileSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import {
  confirmedRequirements,
  defaults,
  exclusion,
  rankDestinations,
  recommendedDirectories,
  requirements,
  type Destination,
  type ProductProfile,
} from "@/lib/submissions/selection"
import { startInput } from "@/lib/submissions/input"

const product: ProductProfile = {
  type: "saas",
  platforms: ["web"],
  category: "Productivity",
  keywords: [],
}
const item: Destination = {
  slug: "catalog",
  name: "Catalog",
  domain: "catalog.example",
  logo: null,
  productTypes: ["saas"],
  category: "software",
  pricing: "free",
  method: "form",
  reciprocal: "none",
  instructionsOnly: false,
  eligibility: "Working software",
  priceNote: "Free",
  stale: false,
  rating: 75,
  version: "v1",
  inUse: false,
}

describe("directory selection", () => {
  it("keeps paid, uncertain, duplicate and incompatible directories out in both modes", () => {
    for (const mode of ["manual", "automatic"] as const) {
      const prefs = { ...defaults, mode }
      expect(exclusion(product, item, prefs)).toBeNull()
      const blocked: Partial<Destination>[] = [
        { slug: "shipyard-hq" },
        { inUse: true },
        { productTypes: ["mobile_app"] },
        { pricing: "paid" },
        { pricing: "unknown" },
        { reciprocal: "unknown" },
        { slug: "firefox-addons" },
      ]
      for (const patch of blocked)
        expect(exclusion(product, { ...item, ...patch }, prefs)).toBeTruthy()
    }
  })
  it("lets members add account and badge routes, then checks their consent at review", () => {
    const account: Destination = { ...item, slug: "account", method: "account" }
    const badge: Destination = {
      ...item,
      slug: "badge",
      reciprocal: "required",
    }
    for (const mode of ["automatic", "manual"] as const) {
      const prefs = { ...defaults, mode }
      const rows = rankDestinations(product, [item, account, badge], prefs)
      expect(rows.every((row) => !row.reason)).toBe(true)
      expect(recommendedDirectories(rows)).toEqual([item])
      expect(confirmedRequirements(requirements([item]), prefs)).toBe(true)
      const both = requirements([account, badge])
      expect(confirmedRequirements(both, prefs)).toBe(false)
      expect(confirmedRequirements(both, { ...prefs, allowLinks: true })).toBe(
        false,
      )
      expect(
        confirmedRequirements(both, { ...prefs, allowAccounts: true }),
      ).toBe(false)
      expect(
        confirmedRequirements(both, {
          ...prefs,
          allowLinks: true,
          allowAccounts: true,
        }),
      ).toBe(true)
    }
  })
  it("requires a current DR at the chosen threshold", () => {
    const prefs = {
      ...defaults,
      allowLinks: true,
      allowAccounts: true,
      minimumDr: 75,
    }
    const route: Destination = {
      ...item,
      method: "account",
      reciprocal: "required",
      pricing: "freemium",
    }
    expect(exclusion(product, route, prefs)).toBeNull()
    for (const patch of [{ rating: null }, { rating: 74.9 }, { stale: true }])
      expect(exclusion(product, { ...route, ...patch }, prefs)).toBeTruthy()
    expect(
      exclusion(product, { ...route, pricing: "paid" }, prefs),
    ).toBeTruthy()
  })
  it("uses specialist evidence for recommendations without blocking explicit choices", () => {
    const ai: Destination = { ...item, slug: "ai", category: "ai_tools" }
    for (const mode of ["automatic", "manual"] as const) {
      const prefs = { ...defaults, mode }
      const rows = rankDestinations(product, [item, ai], prefs)
      expect(rows.every((row) => !row.reason)).toBe(true)
      expect(recommendedDirectories(rows)).toEqual([item])
      const relevant = rankDestinations(
        { ...product, keywords: ["machine learning"] },
        [item, ai],
        prefs,
      )
      expect(recommendedDirectories(relevant)).toEqual([ai, item])
    }
  })
  it("ranks recommendations first and breaks ties by slug", () => {
    const other = { ...item, slug: "also" }
    const account: Destination = {
      ...item,
      slug: "account",
      rating: 98,
      method: "account",
    }
    const rows = rankDestinations(product, [account, item, other], defaults)
    expect(rows.map((row) => row.item)).toEqual([other, item, account])
    expect(recommendedDirectories(rows)).toEqual([other, item])
  })
  it("preselects all qualifying matches without a directory count limit", () => {
    const items = Array.from({ length: 40 }, (_, n) => ({
      ...item,
      slug: "free-" + n,
    }))
    expect(
      recommendedDirectories(rankDestinations(product, items, defaults)),
    ).toHaveLength(items.length)
  })
  it("does not accept extra secret fields or a client-provided execution state", () => {
    const payload = {
      requestId: "02c05d11-d230-4f98-af71-9ec439cbd66a",
      productVersion: "v1",
      tagline: "short",
      description: "text",
      preferences: defaults,
      destinations: [{ slug: "catalog", version: "v1" }],
      confirmed: true,
    }
    expect(startInput.safeParse(payload).success).toBe(true)
    const destinations = Array.from({ length: 120 }, (_, i) => ({
      slug: "catalog-" + i,
      version: "v1",
    }))
    expect(startInput.safeParse({ ...payload, destinations }).success).toBe(
      true,
    )
    for (const patch of [
      { confirmed: false },
      { password: "field" },
      { state: "running" },
      { destinations: [] },
      { destinations: [...payload.destinations, ...payload.destinations] },
      { preferences: { ...defaults, allowPayment: true } },
    ])
      expect(startInput.safeParse({ ...payload, ...patch }).success).toBe(false)
  })
})

describe("submission migration", () => {
  const db = new PGlite()
  beforeAll(async () => {
    await db.exec(`
      CREATE TABLE "User" (id text PRIMARY KEY);
      CREATE TABLE "Product" (id text PRIMARY KEY);
      CREATE TABLE "SubmissionDirectory" (slug text PRIMARY KEY);
      INSERT INTO "User" VALUES('owner'),('another');
      INSERT INTO "Product" VALUES('product'),('other');
      INSERT INTO "SubmissionDirectory" VALUES('catalog');
    `)
    await db.exec(
      readFileSync(
        "prisma/migrations/20261218000000_submission_campaigns/migration.sql",
        "utf8",
      ),
    )
    await db.exec(
      readFileSync(
        "prisma/migrations/20261218000100_campaign_inboxes/migration.sql",
        "utf8",
      ),
    )
    await db.exec(`INSERT INTO "SubmissionCampaign"(id,"productId","ownerId","requestId",mode,snapshot,preferences,"updatedAt") VALUES
      ('one','product','owner','a','automatic','{}','{}',now()),
      ('two','product','owner','b','manual','{}','{}',now());
    `)
  }, 30000)
  afterAll(async () => {
    await db.close()
  })

  it("persists pending selections without execution approval", async () => {
    const { rows } = await db.query(
      `SELECT state,"approvedAt","mailboxId","consentVersion" FROM "SubmissionCampaign" WHERE id='one'`,
    )
    expect(rows).toEqual([
      {
        state: "pending",
        approvedAt: null,
        mailboxId: null,
        consentVersion: null,
      },
    ])
    await expect(
      db.query(
        `UPDATE "SubmissionCampaign" SET state='running' WHERE id='one'`,
      ),
    ).rejects.toThrow(/SubmissionCampaign_scope/)
    await expect(
      db.query(
        `UPDATE "SubmissionCampaign" SET "approvedAt"=now() WHERE id='one'`,
      ),
    ).rejects.toThrow(/SubmissionCampaign_scope/)
  })
  it("scopes inboxes to one owner and campaign and erases credentials when detached", async () => {
    await db.exec(`
      INSERT INTO "SubmissionMailbox"(id,"ownerId",provider,"addressHint","expiresAt")
        VALUES ('inbox','owner','email','a•••@e•••.org',now()+interval '30 days'),
               ('foreign','another','email',null,now()+interval '1 day');
      INSERT INTO "SubmissionCredential"(id,"mailboxId",ciphertext,"keyRef","keyVersion",nonce,"authTag","expiresAt")
        VALUES ('login','inbox','sealed','unique',1,'123456789012','1234567890123456',now()+interval '30 days');
      INSERT INTO "SubmissionCampaign"(id,"productId","ownerId","requestId",mode,snapshot,preferences,"updatedAt","mailboxId")
        VALUES ('with-inbox','product','owner','valid','manual','{}','{}',now(),'inbox');
    `)
    await expect(
      db.query(
        `UPDATE "SubmissionCampaign" SET "mailboxId"='foreign' WHERE id='one'`,
      ),
    ).rejects.toThrow(/foreign key/i)
    await expect(
      db.query(
        `UPDATE "SubmissionCampaign" SET "mailboxId"='inbox' WHERE id='one'`,
      ),
    ).rejects.toThrow(/unique/i)
    await expect(
      db.query(
        `UPDATE "SubmissionMailbox" SET "expiresAt"=now()+interval '31 days' WHERE id='inbox'`,
      ),
    ).rejects.toThrow(/SubmissionMailbox_lifetime/)
    await expect(
      db.query(
        `UPDATE "SubmissionCampaign" SET "state"='cancelled',"closedAt"=now() WHERE id='with-inbox'`,
      ),
    ).rejects.toThrow(/SubmissionCampaign_scope/)
    await db.exec(
      `UPDATE "SubmissionCampaign" SET "state"='cancelled',"closedAt"=now(),"mailboxId"=NULL WHERE id='with-inbox'`,
    )
    const { rows } =
      await db.query(`SELECT "addressHint", "disconnectedAt" IS NOT NULL AS disconnected,
      "deletedAt" IS NOT NULL AND "revokedAt" IS NOT NULL AS erased,
      num_nonnulls(ciphertext,"keyRef","keyVersion",nonce,"authTag") AS leftovers
      FROM "SubmissionMailbox" m JOIN "SubmissionCredential" c ON c."mailboxId"=m.id WHERE m.id='inbox'`)
    expect(rows).toEqual([
      { addressHint: null, disconnected: true, erased: true, leftovers: 0 },
    ])
  })

  it("pins each target to its campaign, enforces uniqueness across campaigns and releases a cancelled choice", async () => {
    const insert = (campaign: string, owner = "owner", product = "product") =>
      db.query(
        `
      INSERT INTO "SubmissionTarget"(id,"campaignId","productId","ownerId","directorySlug",terms,"updatedAt")
      VALUES ($1,$1,$2,$3,'catalog','{}',now()) RETURNING execution,outcome,review`,
        [campaign, product, owner],
      )
    await expect(insert("one", "another")).rejects.toThrow(/foreign key/i)
    await expect(insert("one", "owner", "other")).rejects.toThrow(
      /foreign key/i,
    )
    expect((await insert("one")).rows).toEqual([
      { execution: "pending", outcome: "pending", review: "pending" },
    ])
    await expect(insert("two")).rejects.toThrow(/SubmissionTarget_one_listing/)
    await expect(
      db.query(
        `UPDATE "SubmissionTarget" SET review='accepted' WHERE id='one'`,
      ),
    ).rejects.toThrow(/SubmissionTarget_publication/)
    await db.query(
      `UPDATE "SubmissionTarget" SET execution='cancelled' WHERE id='one'`,
    )
    expect((await insert("two")).rows).toHaveLength(1)
  })
  it("prevents incomplete encrypted records and unscoped credentials", async () => {
    await expect(
      db.query(
        `INSERT INTO "SubmissionCredential"(id,"expiresAt") VALUES('orphan',now()+interval '1 day')`,
      ),
    ).rejects.toThrow(/SubmissionCredential_envelope/)
    await db.query(
      `INSERT INTO "SubmissionDirectoryAccount"(id,"ownerId","directorySlug","loginUrl",method) VALUES('a','owner','catalog','https://catalog.example','account')`,
    )
    await expect(
      db.query(
        `INSERT INTO "SubmissionCredential"(id,"accountId","expiresAt") VALUES('missing','a',now()+interval '1 day')`,
      ),
    ).rejects.toThrow(/SubmissionCredential_envelope/)
  })
})
