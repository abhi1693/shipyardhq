import "server-only"

import prisma from "@/lib/prisma"
import {
  cleanWebsiteUrlInput,
  productWebsiteInputError,
} from "@/lib/productWizard/transform"
import { normalizePublicUrl } from "@/lib/server/public-html"
import type { Prisma } from "@/lib/vendor/prisma/client"

const duplicateMessage = "A product with this website URL already exists."
export const duplicateWebsiteError = {
  error: duplicateMessage,
  fieldErrors: { websiteUrl: duplicateMessage },
}

export function parseProductWebsite(raw: unknown) {
  const invalid = { website: null, error: "Enter a valid product website." }
  if (typeof raw !== "string" || raw.length > 2048) return invalid
  const url = raw.trim()
  try {
    const website = normalizePublicUrl(
      /^[^/:?#]+:\d+(?:[/?#]|$)/.test(url) ? `https://${url}` : url,
    )
    const error = productWebsiteInputError(url)
    return error ? { website: null, error } : { website, error: null }
  } catch {
    return invalid
  }
}

function websiteIdentity(url: URL) {
  // Legacy paths still occupy their host. Keep product subdomains distinct.
  const hostname = url.hostname.replace(/^www\./, "").replace(/\.$/, "")
  return { hostname, key: `${hostname}:${url.port}` }
}

function storedWebsite(value?: string) {
  return value ? URL.parse(cleanWebsiteUrlInput(value)) : null
}

/** Called while holding the same host lock as new listings. */
export async function findMemberDraftForWebsite(
  tx: Prisma.TransactionClient,
  userId: string,
  website: URL,
) {
  const { hostname, key } = websiteIdentity(website)
  const matches = await tx.$queryRaw<Array<{ id: string; websiteUrl: string }>>`
    SELECT id, payload->>'websiteUrl' AS "websiteUrl"
    FROM "ProductDraft"
    WHERE "userId"=${userId} AND mode='member'
      AND strpos(lower(payload->>'websiteUrl'),${hostname}) > 0
    ORDER BY "updatedAt" DESC,id DESC`
  return matches.find((row) => {
    const url = storedWebsite(row.websiteUrl)
    return url && websiteIdentity(url).key === key
  })?.id
}

/** Under the same lock, prevent retargeting one private draft onto another. */
export async function conflictingMemberDraft(
  tx: Prisma.TransactionClient,
  userId: string,
  website: URL | null,
  previousUrl?: string,
) {
  if (!website) return
  const previous = storedWebsite(previousUrl)
  if (
    previous &&
    websiteIdentity(previous).key === websiteIdentity(website).key
  )
    return
  const existingDraftId = await findMemberDraftForWebsite(tx, userId, website)
  if (!existingDraftId) return
  const error = "You already have a draft for this website."
  return { error, fieldErrors: { websiteUrl: error }, existingDraftId }
}

export async function withAvailableProductWebsite<T>(
  website: URL | null,
  write: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T | null> {
  // Incomplete drafts can be saved without a website.
  if (!website) return write(prisma)
  const { hostname, key } = websiteIdentity(website)
  return prisma.$transaction(async (tx) => {
    // Serialize the check and write for this URL, including concurrent submissions.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`
    const candidates = await tx.product.findMany({
      where: { websiteUrl: { contains: hostname, mode: "insensitive" } },
      select: { websiteUrl: true },
    })
    for (const { websiteUrl } of candidates) {
      const existing = storedWebsite(websiteUrl)
      if (existing && websiteIdentity(existing).key === key) return null
    }
    return write(tx)
  })
}
