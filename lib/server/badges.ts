import prisma from "@/lib/prisma"
import { registerEventHandler } from "@/lib/server/events"

const DAY_IN_MS = 24 * 60 * 60 * 1000
const DEFAULT_NEW_BADGE_DAYS = 1

async function getNewBadgeContext(productId: string) {
  return prisma.product.findUnique({
    where: { id: productId },
    select: { createdAt: true },
  })
}

function computeExpiry(anchor: Date) {
  return new Date(anchor.getTime() + DEFAULT_NEW_BADGE_DAYS * DAY_IN_MS)
}

// Auto-assign the "new" badge for newly created products
registerEventHandler({
  event: "product.created",
  id: "badges.auto-assign-new",
  queue: "high",
  handler: async ({ productId }) => {
    const badge = "new"

    try {
      const context = await getNewBadgeContext(productId)
      if (!context) return
      const expiresAt = computeExpiry(context.createdAt)

      const existing = await prisma.productBadge.findFirst({
        where: { productId, badge },
      })

      if (existing) {
        // If already exists, leave as-is; optionally refresh expiry if missing
        if (!existing.expiresAt && expiresAt) {
          await prisma.productBadge.update({
            where: { id: existing.id },
            data: { expiresAt },
          })
        }
        return
      }

      await prisma.productBadge.create({
        data: { productId, badge, expiresAt },
      })
    } catch (err) {
      console.error("Failed to assign 'new' badge:", err)
    }
  },
})

// Default behavior for manual badge assignments
registerEventHandler({
  event: "badge.assigned",
  id: "badges.apply-default-expiry",
  queue: "default",
  handler: async ({ id, productId, badge, expiresAt }) => {
    try {
      // If an expiry was provided, respect it.
      if (expiresAt) return

      if (badge === "new") {
        const context = await getNewBadgeContext(productId)
        if (!context) return
        const computed = computeExpiry(new Date())
        if (!computed) return
        await prisma.productBadge.update({
          where: { id },
          data: { expiresAt: computed },
        })
        return
      }

      let ttlMs: number | null = null
      switch (badge) {
        case "featured":
          ttlMs = 7 * DAY_IN_MS // default 7 days
          break
        case "trending":
          ttlMs = DAY_IN_MS // 24 hours
          break
        case "editor-pick":
          ttlMs = null // no default expiry
          break
        default:
          ttlMs = null
      }

      if (ttlMs != null) {
        await prisma.productBadge.update({
          where: { id },
          data: { expiresAt: new Date(Date.now() + ttlMs) },
        })
      }
    } catch (err) {
      console.error("Failed to apply default expiry for badge:", badge, err)
    }
  },
})

// Hooks for future behavior (examples)
registerEventHandler({
  event: "product.updated",
  id: "badges.refresh-new-badge",
  queue: "default",
  handler: async ({ productId }) => {
    // Ensure "new" badge exists if product is within the badge window
    try {
      const context = await getNewBadgeContext(productId)
      if (!context) return
      const ageMs = Date.now() - context.createdAt.getTime()
      const badgeWindowMs = DEFAULT_NEW_BADGE_DAYS * DAY_IN_MS
      if (ageMs < badgeWindowMs) {
        const existing = await prisma.productBadge.findFirst({
          where: { productId, badge: "new" },
        })
        if (!existing) {
          const expiresAt = computeExpiry(context.createdAt)
          await prisma.productBadge.create({
            data: {
              productId,
              badge: "new",
              expiresAt,
            },
          })
        }
      }
    } catch (err) {
      console.error("product.updated listener failed:", err)
    }
  },
})

registerEventHandler({
  event: "product.deleted",
  id: "badges.deleted-cleanup",
  mode: "async",
  queue: "default",
  handler: async () => {
    // Badges cascade delete with Prisma relation, but we could log/metrics here.
  },
})
