import "server-only"
import { createHash, randomUUID } from "node:crypto"
import { currentRating } from "@/lib/directories/catalog"
import { directoryMediaUrl, mediaKeyPattern } from "@/lib/directories/media"
import type {
  Prisma,
  SubmissionCampaignState,
} from "@/lib/vendor/prisma/client"
import {
  confirmedRequirements,
  exclusion,
  requirements,
  type Destination,
} from "./selection"
import type { CampaignInput, ChangeInboxInput, StartInput } from "./input"
import { inboxConfigured, storeInbox } from "./mailbox"
import { SubmissionError } from "./errors"

export { SubmissionError }
export type Db = Prisma.TransactionClient
export type Owner = { clerkId: string; slug: string }

export const stale =
  "This campaign or its requirements changed. Refresh to review the latest information."

// A retry can return a directory to pending. Its history must still prevent
// cancellation, even if the campaign status hasn't caught up with the work.
const untouchedTarget = {
  execution: "pending",
  outcome: "pending",
  review: "pending",
  revision: 0,
  submittedAt: null,
  publishedAt: null,
  receiptUrl: null,
  listingUrl: null,
  accountId: null,
  attempts: { none: {} },
  actions: { none: {} },
  proofs: { none: {} },
  decisions: { none: {} },
  events: { none: { kind: { not: "selection_saved" } } },
} satisfies Prisma.SubmissionTargetWhereInput

const untouchedCount = { select: { targets: { where: untouchedTarget } } }

function canCancel(campaign: {
  state: SubmissionCampaignState
  targets: readonly unknown[]
  _count: { targets: number }
}) {
  return (
    campaign.state === "pending" &&
    campaign.targets.length > 0 &&
    campaign._count.targets === campaign.targets.length
  )
}

function fingerprint(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex")
}

function logoUrl(key: string | null) {
  return key && mediaKeyPattern.logo.test(key) ? directoryMediaUrl(key) : null
}

export async function ownedProduct(db: Db, { clerkId, slug }: Owner) {
  const product = await db.product.findUnique({
    where: {
      slug,
      status: "published",
      user: { clerkId, status: "active", onboardedAt: { not: null } },
    },
    select: {
      id: true,
      userId: true,
      name: true,
      slug: true,
      websiteUrl: true,
      logo: true,
      bannerImage: true,
      tagline: true,
      description: true,
      category: { select: { name: true } },
      keywords: true,
      type: true,
      platforms: true,
      pricingModel: true,
      ProductMedia: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { imageUrl: true },
      },
    },
  })
  if (!product) throw new SubmissionError("This product is unavailable.")
  const { id, userId, category, ProductMedia, ...fields } = product
  const profile = {
    ...fields,
    category: category.name,
    screenshots: ProductMedia.map((m) => m.imageUrl),
  }
  return {
    scope: { ownerId: userId, productId: id },
    profile,
    version: fingerprint({ id, profile }),
  }
}

type Scope = Awaited<ReturnType<typeof ownedProduct>>["scope"]

async function destinations(db: Db, scope: Scope): Promise<Destination[]> {
  const rows = await db.submissionDirectory.findMany({
    where: { status: "published", slug: { not: "shipyard-hq" } },
    select: {
      slug: true,
      name: true,
      domain: true,
      logo: true,
      category: true,
      productTypes: true,
      pricing: true,
      priceNote: true,
      eligibility: true,
      method: true,
      instructionsOnly: true,
      reciprocal: true,
      updatedAt: true,
      ratings: {
        orderBy: { measuredOn: "desc" },
        take: 1,
        select: { rating: true, measuredOn: true, version: true },
      },
      targets: {
        where: {
          productId: scope.productId,
          OR: [
            { outcome: { in: ["submitted", "published"] } },
            {
              execution: {
                in: [
                  "pending",
                  "queued",
                  "processing",
                  "blocked",
                  "waiting",
                  "failed",
                ],
              },
            },
          ],
        },
        select: { id: true },
        take: 1,
      },
    },
  })
  const now = Date.now()
  return rows.map(({ ratings, targets, logo, updatedAt, ...item }) => {
    const score = currentRating(ratings[0], now)
    return {
      ...item,
      ...score,
      logo: logoUrl(logo),
      inUse: !!targets.length,
      version: fingerprint({ item, updatedAt, ratings, score }),
    }
  })
}

export async function campaignOptions(db: Db, owner: Owner) {
  const { scope, profile, version } = await ownedProduct(db, owner)
  // One idempotency key per form, including retries from browsers without randomUUID.
  return {
    profile,
    version,
    canStoreInbox: inboxConfigured(),
    requestId: randomUUID(),
    items: await destinations(db, scope),
  }
}
export type CampaignOptions = Awaited<ReturnType<typeof campaignOptions>>

export async function startCampaign(db: Db, owner: Owner, input: StartInput) {
  const { scope, profile, version } = await ownedProduct(db, owner)
  const existing = await db.submissionCampaign.findFirst({
    where: { ...scope, requestId: input.requestId },
    select: { id: true, preferences: true },
  })
  // An identical request ID must never replace credentials on a retry.
  // Exclude even password-derived hashes from permanent campaign metadata.
  const { inbox, ...selection } = input
  const requestHash = fingerprint(
    inbox ? { ...selection, inbox: true } : selection,
  )
  if (existing) {
    if (
      (existing.preferences as { requestHash?: string }).requestHash !==
      requestHash
    )
      throw new SubmissionError(stale)
    return existing.id
  }
  if (input.productVersion !== version) throw new SubmissionError(stale)
  const items = await destinations(db, scope)
  const { preferences } = input
  // Recheck the exact reviewed destinations. Never add newly eligible matches
  // or replace a choice that has become unavailable.
  const bySlug = new Map(items.map((item) => [item.slug, item]))
  const selected = input.destinations.map(({ slug, version }) => {
    const item = bySlug.get(slug)
    if (
      !item ||
      item.version !== version ||
      exclusion(profile, item, preferences)
    )
      throw new SubmissionError(stale)
    return item
  })

  if (!confirmedRequirements(requirements(selected), preferences))
    throw new SubmissionError(
      "Review the account and website requirements for your selection.",
    )

  const campaign = await db.submissionCampaign.create({
    data: {
      ...scope,
      requestId: input.requestId,
      mode: preferences.mode,
      state: "pending",
      snapshot: {
        ...profile,
        tagline: input.tagline,
        description: input.description,
      },
      preferences: { ...preferences, requestHash },
    },
    select: { id: true },
  })
  if (inbox) {
    const mailboxId = await storeInbox(
      db,
      { ...scope, campaignId: campaign.id },
      inbox,
    )
    await db.submissionCampaign.update({
      where: { id: campaign.id, ...scope, state: "pending" },
      data: { mailboxId },
      select: { id: true },
    })
  }
  // All inserts use the same transaction. Never trust client supplied costs,
  // account requirements, ownership, DR or target state.
  const targets = await db.submissionTarget.createManyAndReturn({
    select: { id: true },
    data: selected.map((item) => ({
      ...scope,
      campaignId: campaign.id,
      directorySlug: item.slug,
      terms: { ...item },
      execution: "pending",
    })),
  })
  await db.submissionEvent.createMany({
    data: targets.map(({ id }) => ({
      targetId: id,
      sequence: 0,
      actor: "member",
      kind: "selection_saved",
    })),
  })
  return campaign.id
}

export async function dashboard(db: Db, owner: Owner, campaignId?: string) {
  const { scope, profile } = await ownedProduct(db, owner)
  const now = new Date()
  const campaigns = await db.submissionCampaign.findMany({
    where: scope,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: { id: true, createdAt: true, state: true },
  })
  const selected = campaigns.find((c) => c.id === campaignId) ?? campaigns[0]
  const detail =
    selected &&
    (await db.submissionCampaign.findUnique({
      where: { ...scope, id: selected.id },
      select: {
        state: true,
        _count: untouchedCount,
        mode: true,
        updatedAt: true,
        snapshot: true,
        mailbox: {
          select: {
            addressHint: true,
            expiresAt: true,
            disconnectedAt: true,
            _count: {
              select: {
                credentials: {
                  where: {
                    deletedAt: null,
                    revokedAt: null,
                    expiresAt: { gt: now },
                  },
                },
              },
            },
          },
        },
        targets: {
          orderBy: { directorySlug: "asc" },
          select: { id: true, terms: true },
        },
      },
    }))
  // Keep the selector lightweight and project only the fields needed for this view.
  const snapshot = detail?.snapshot as typeof profile | undefined
  const campaign =
    detail && snapshot
      ? {
          ...selected,
          canCancel: canCancel(detail),
          mode: detail.mode,
          updatedAt: detail.updatedAt,
          inbox:
            detail.mailbox &&
            !detail.mailbox.disconnectedAt &&
            detail.mailbox.expiresAt > now &&
            detail.mailbox._count.credentials > 0
              ? {
                  addressHint: detail.mailbox.addressHint,
                  expiresAt: detail.mailbox.expiresAt,
                }
              : null,
          snapshot: {
            name: snapshot.name,
            websiteUrl: snapshot.websiteUrl,
            tagline: snapshot.tagline,
            description: snapshot.description,
          },
          targets: detail.targets.map(({ id, terms }) => {
            const {
              slug,
              name,
              domain,
              logo,
              method,
              instructionsOnly,
              reciprocal,
              rating,
            } = terms as Destination
            return {
              id,
              directory: {
                slug,
                name,
                domain,
                logo,
                method,
                instructionsOnly,
                reciprocal,
                rating,
              },
            }
          }),
        }
      : null
  return {
    product: { slug: profile.slug, name: profile.name },
    canStoreInbox: inboxConfigured(),
    campaigns,
    campaign,
  }
}

export type Dashboard = Awaited<ReturnType<typeof dashboard>>
export type Campaign = NonNullable<Dashboard["campaign"]>

async function readForUpdate(db: Db, owner: Owner, input: CampaignInput) {
  const { scope } = await ownedProduct(db, owner)
  const campaign = await db.submissionCampaign.findFirst({
    where: { id: input.campaignId, ...scope },
    select: {
      state: true,
      updatedAt: true,
      mailboxId: true,
      _count: untouchedCount,
      targets: { select: { id: true, revision: true } },
    },
  })
  if (!campaign) throw new SubmissionError(stale)
  return { scope, campaign }
}

export async function changeCampaignInbox(
  db: Db,
  owner: Owner,
  input: ChangeInboxInput,
) {
  const { scope, campaign } = await readForUpdate(db, owner, input)
  if (campaign.updatedAt.toISOString() !== input.version)
    throw new SubmissionError(stale)
  if (input.inbox && !canCancel(campaign))
    throw new SubmissionError(
      "Only an untouched pending campaign can receive a new inbox.",
    )
  // Owners can revoke access even after work has started.
  if (!input.inbox && !campaign.mailboxId) return
  const mailboxId = input.inbox
    ? await storeInbox(
        db,
        { ...scope, campaignId: input.campaignId },
        input.inbox,
      )
    : null
  await db.submissionCampaign.update({
    where: {
      ...scope,
      id: input.campaignId,
      state: campaign.state,
      updatedAt: campaign.updatedAt,
      mailboxId: campaign.mailboxId,
    },
    data: { mailboxId },
    select: { id: true },
  })
}

export async function cancelPendingCampaign(
  db: Db,
  owner: Owner,
  input: CampaignInput,
) {
  const { scope, campaign } = await readForUpdate(db, owner, input)
  if (campaign.state === "cancelled") return
  if (!canCancel(campaign))
    throw new SubmissionError(
      "Work has started on this campaign. It can no longer be cancelled.",
    )
  if (campaign.updatedAt.toISOString() !== input.version)
    throw new SubmissionError(stale)
  await db.submissionCampaign.update({
    where: {
      ...scope,
      id: input.campaignId,
      state: "pending",
      updatedAt: campaign.updatedAt,
    },
    data: { state: "cancelled", closedAt: new Date(), mailboxId: null },
  })
  const { count } = await db.submissionTarget.updateMany({
    where: { ...scope, campaignId: input.campaignId, ...untouchedTarget },
    data: { execution: "cancelled", revision: { increment: 1 } },
  })
  if (count !== campaign.targets.length) throw new SubmissionError(stale)
  await db.submissionEvent.createMany({
    data: campaign.targets.map((t) => ({
      targetId: t.id,
      sequence: t.revision + 1,
      actor: "member",
      kind: "cancelled",
    })),
  })
}
