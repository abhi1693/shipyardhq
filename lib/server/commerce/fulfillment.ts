import "server-only"
import { z } from "zod"
import { randomUUID } from "node:crypto"
import prisma from "@/lib/prisma"
import { assistedConsent } from "@/lib/submissions/input"
import type { Prisma } from "@/lib/vendor/prisma/client"
import { CommerceError, audit, paidUse, restore } from "./ledger"

function authorizedTasks(actor: string): Prisma.SubmissionTargetWhereInput {
  return {
    ownerId: { not: actor },
    campaign: {
      state: "running",
      consentVersion: assistedConsent,
      approvedAt: { not: null },
    },
    commerceUse: {
      ...paidUse(),
      line: { sku: "directories", order: paidUse().line.order },
    },
    execution: { in: ["queued", "processing"] },
    outcome: "pending",
  }
}

export async function submissionQueue(actor: string) {
  return prisma.submissionTarget.findMany({
    where: authorizedTasks(actor),
    orderBy: [{ campaign: { approvedAt: "asc" } }, { id: "asc" }],
    take: 100,
    select: {
      id: true,
      revision: true,
      execution: true,
      directory: {
        select: { name: true, domain: true, slug: true, status: true },
      },
      campaign: { select: { approvedAt: true, snapshot: true } },
      attempts: {
        where: { finishedAt: null },
        select: { workerId: true, leaseUntil: true },
        take: 1,
      },
    },
  })
}

const decision = z.strictObject({
  id: z.string().min(1).max(128),
  revision: z.number().int().nonnegative(),
  action: z.enum(["claim", "submit", "skip"]),
  receipt: z.string().trim().max(2048).default(""),
})

export function validateReceipt(raw: string, domain: string) {
  const url = URL.parse(raw)
  const host = domain.toLowerCase().replace(/^www\./, "")
  if (
    !url ||
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !(url.hostname === host || url.hostname.endsWith("." + host)) ||
    [...url.searchParams.keys()].some((k) =>
      /token|secret|password|session|auth|code/i.test(k),
    )
  )
    throw new CommerceError(
      "Use a shareable HTTPS receipt on the directory’s domain without login details.",
    )
  return url.href
}

// Staff submit manually, outside this application. Claim the row before
// starting, so another reviewer sees who owns it. Never expose an inbox.
export async function handleSubmission(actor: string, input: unknown) {
  const parsed = decision.safeParse(input)
  if (!parsed.success) throw new CommerceError("Invalid directory action.")
  const { action, id, revision, receipt } = parsed.data
  return prisma.$transaction(
    async (tx) => {
      const now = new Date()
      const target = await tx.submissionTarget.findFirst({
        where: { ...authorizedTasks(actor), id, revision },
        select: {
          campaignId: true,
          ownerId: true,
          execution: true,
          productId: true,
          campaign: {
            select: {
              product: { select: { userId: true, status: true, slug: true } },
            },
          },
          commerceUse: {
            select: {
              id: true,
              productId: true,
              line: { select: { order: { select: { userId: true } } } },
            },
          },
          directory: { select: { domain: true, status: true } },
          attempts: {
            where: { finishedAt: null },
            select: { id: true, workerId: true, leaseUntil: true },
            take: 1,
          },
        },
      })
      const use = target?.commerceUse
      if (
        !target ||
        !use ||
        use.productId !== target.productId ||
        use.line.order.userId !== target.ownerId
      )
        throw new CommerceError(
          "The task or its payment changed. Refresh and try again.",
        )
      const attempt = target.attempts[0]
      const product = target.campaign.product
      if (action === "claim") {
        if (attempt && attempt.leaseUntil > now)
          throw new CommerceError(
            "Another reviewer already claimed this directory.",
          )
        if (attempt)
          await tx.submissionAttempt.update({
            where: { id: attempt.id },
            data: { finishedAt: now, resultCode: "expired" },
          })
        await tx.submissionAttempt.create({
          data: {
            targetId: id,
            workerId: actor,
            number: revision,
            requestId: randomUUID(),
            leaseUntil: new Date(now.getTime() + 60 * 60 * 1000),
          },
        })
      } else {
        if (
          target.execution !== "processing" ||
          attempt?.workerId !== actor ||
          attempt.leaseUntil <= now
        )
          throw new CommerceError("Claim this task first.")
        if (
          action === "submit" &&
          (product.status !== "published" ||
            product.userId !== target.ownerId ||
            target.directory.status !== "published")
        )
          throw new CommerceError(
            "The listing or directory is unavailable. Return the credit.",
          )
        if (action === "skip")
          await restore(tx, use.id, "Could not submit to directory")
        await tx.submissionAttempt.update({
          where: { id: attempt.id },
          data: { finishedAt: now, resultCode: action },
        })
      }
      const data: Prisma.SubmissionTargetUpdateInput =
        action === "claim"
          ? { execution: "processing" }
          : action === "skip"
            ? { execution: "skipped" }
            : {
                execution: "waiting",
                outcome: "submitted",
                submittedAt: now,
                receiptUrl: validateReceipt(receipt, target.directory.domain),
              }
      await tx.submissionTarget.update({
        where: { id, revision },
        data: { ...data, revision: { increment: 1 } },
        select: { id: true },
      })
      await tx.submissionEvent.create({
        data: {
          targetId: id,
          sequence: revision + 1,
          actor: "staff",
          kind: "assistance_" + action,
        },
      })
      if (action !== "claim")
        await tx.submissionCampaign.updateMany({
          where: {
            id: target.campaignId,
            state: "running",
            targets: { none: { execution: { in: ["queued", "processing"] } } },
          },
          data: { state: "completed", closedAt: now, mailboxId: null },
        })
      await audit(tx, actor, id, "directory." + action)
      return product.slug
    },
    { isolationLevel: "Serializable" },
  )
}
