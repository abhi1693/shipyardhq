"use server"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { CommerceError } from "@/lib/server/commerce/ledger"
import prisma from "@/lib/prisma"
import { memberProductSubmissionsPath } from "@/lib/routes"
import {
  stale,
  startCampaign,
  queueCampaign,
  cancelPendingCampaign,
  changeCampaignInbox,
  SubmissionError,
  type Db,
  type Owner,
} from "@/lib/submissions/campaigns"
import {
  campaignInput,
  changeInboxInput,
  allowsInboxOrigin,
  startInput,
  queueInput,
} from "@/lib/submissions/input"
import type { ZodType } from "zod"

async function mutate<T extends object>(
  slug: string,
  schema: ZodType<T>,
  raw: unknown,
  apply: (db: Db, owner: Owner, input: T) => Promise<string | void>,
) {
  const { userId } = await auth.protect()
  const data = schema.safeParse(raw)
  if (typeof slug !== "string" || !slug || slug.length > 200 || !data.success)
    return { error: "Check the required fields and try again." }
  if (
    "inbox" in data.data &&
    data.data.inbox &&
    !allowsInboxOrigin((await headers()).get("origin"))
  )
    return { error: "Use HTTPS to save an inbox." }
  try {
    const id = await prisma.$transaction(
      (db) => apply(db, { clerkId: userId, slug }, data.data),
      { isolationLevel: "Serializable" },
    )
    revalidatePath(memberProductSubmissionsPath(slug))
    revalidatePath(memberProductSubmissionsPath(slug) + "/new")
    return { error: null, id: id || null }
  } catch (error) {
    if (error instanceof SubmissionError || error instanceof CommerceError)
      return { error: error.message }
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      ["P2002", "P2025", "P2034"].includes(String(error.code))
    )
      return { error: stale }
    return { error: "We couldn’t save this change. Refresh and try again." }
  }
}

export async function saveCampaign(slug: string, input: unknown) {
  return mutate(slug, startInput, input, startCampaign)
}
export async function cancelCampaign(slug: string, input: unknown) {
  return mutate(slug, campaignInput, input, cancelPendingCampaign)
}
export async function updateInbox(slug: string, input: unknown) {
  return mutate(slug, changeInboxInput, input, changeCampaignInbox)
}

export async function approveAssistance(slug: string, input: unknown) {
  const result = await mutate(slug, queueInput, input, queueCampaign)
  if (!result.error) {
    revalidatePath("/member/purchases")
    revalidatePath("/member/admin/commerce")
  }
  return result
}
