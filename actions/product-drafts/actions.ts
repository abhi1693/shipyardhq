"use server"

import { revalidatePath } from "next/cache"
import { redirect, RedirectType } from "next/navigation"
import {
  MEMBER_OVERVIEW_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  MEMBER_PRODUCTS_PATH,
} from "@/lib/routes"
import { auth } from "@clerk/nextjs/server"

import { createProductAction } from "@/actions/products/actions"
import {
  conflictingMemberDraft,
  duplicateWebsiteError,
  findMemberDraftForWebsite,
  parseProductWebsite,
  withAvailableProductWebsite,
} from "@/lib/server/productWebsite"
import prisma from "@/lib/prisma"
import { deleteBlobPrefix } from "@/lib/blob"
import { removeUnusedProductImages } from "@/lib/server/productImages"
import {
  draftChangedMessage,
  mergeDraftPayload,
  draftTitle,
  isProductDraftStep,
  type ProductDraftMode,
  type ProductDraftStep,
} from "@/lib/productWizard/draft"
import { fieldErrors, partialProductSchema } from "@/lib/productWizard/schema"
import {
  getActiveUserByClerkId,
  INACTIVE_ACCOUNT_MESSAGE,
} from "@/lib/server/userStatus"

function refreshDraftLists() {
  revalidatePath(MEMBER_PRODUCTS_PATH)
  revalidatePath(MEMBER_OVERVIEW_PATH)
  revalidatePath(MEMBER_PRODUCTS_ADD_PATH)
}

async function getCurrentDraftUser() {
  const { userId: clerkId } = await auth()
  if (!clerkId) return { error: "Unauthenticated" as const, user: null }

  const user = await getActiveUserByClerkId(clerkId)
  if (!user) return { error: INACTIVE_ACCOUNT_MESSAGE, user: null }

  return { error: null, user: { ...user, clerkId } }
}

export async function createProductDraft(
  mode: ProductDraftMode,
  websiteUrl?: string,
) {
  const { error, user } = await getCurrentDraftUser()
  if (error || !user) return { error }

  const { website, error: websiteError } = parseProductWebsite(websiteUrl)
  if (websiteUrl !== undefined && websiteError) return { error: websiteError }

  if (mode !== "member") return { error: "Invalid draft type." }
  const draft = await withAvailableProductWebsite(website, async (tx) => {
    if (website) {
      const draftId = await findMemberDraftForWebsite(tx, user.id, website)
      if (draftId) return { draftId, resumed: true }
    }
    const created = await tx.productDraft.create({
      data: {
        userId: user.id,
        mode,
        productId: `prod_${crypto.randomUUID()}`,
        currentStep: "configuration",
        payload: website ? { websiteUrl: website.href } : {},
      },
      select: { id: true },
    })
    return { draftId: created.id }
  })
  if (!draft) return { error: duplicateWebsiteError.error }
  if (!draft.resumed) refreshDraftLists()
  return draft
}

export async function getProductDraftForCurrentUser(
  draftId: string,
  mode: ProductDraftMode,
) {
  const { error, user } = await getCurrentDraftUser()
  if (error || !user || mode !== "member" || typeof draftId !== "string")
    return null

  return prisma.productDraft.findFirst({
    where: {
      id: draftId,
      userId: user.id,
      mode,
    },
    select: {
      id: true,
      productId: true,
      mode: true,
      currentStep: true,
      payload: true,
      updatedAt: true,
    },
  })
}

export async function saveProductDraftAction(input: {
  draftId: string
  expectedUpdatedAt: string
  step: ProductDraftStep
  values: Record<string, unknown>
}): Promise<
  | { success: true; updatedAt: string; error?: never }
  | {
      error: string
      fieldErrors?: Record<string, string>
      existingDraftId?: string
    }
> {
  const { error, user } = await getCurrentDraftUser()
  if (!user) return { error: error || "Sign in to save this draft." }

  if (
    !input ||
    !isProductDraftStep(input.step) ||
    typeof input.draftId !== "string" ||
    !input.values ||
    typeof input.values !== "object" ||
    Array.isArray(input.values)
  ) {
    return { error: "Invalid draft details." }
  }
  const where = { id: input.draftId, userId: user.id, mode: "member" }
  const draft = await prisma.productDraft.findFirst({
    where,
    select: { productId: true, payload: true, updatedAt: true },
  })
  if (!draft) return { error: "This draft is no longer available." }
  if (input.expectedUpdatedAt !== draft.updatedAt.toISOString())
    return { error: draftChangedMessage }
  const previous = mergeDraftPayload(draft.payload)
  const merged = { ...previous, ...input.values }
  const partial = partialProductSchema.safeParse(merged)
  if (!partial.success)
    return {
      error: "Check the highlighted fields.",
      fieldErrors: fieldErrors(partial.error.issues),
    }

  const { website, error: websiteError } = parseProductWebsite(
    partial.data.websiteUrl,
  )
  if (partial.data.websiteUrl && websiteError)
    return { error: websiteError, fieldErrors: { websiteUrl: websiteError } }
  const saved = await withAvailableProductWebsite(website, async (tx) => {
    const conflict = await conflictingMemberDraft(
      tx,
      user.id,
      website,
      previous.websiteUrl,
    )
    if (conflict) return conflict
    return tx.productDraft.updateManyAndReturn({
      where: { ...where, updatedAt: draft.updatedAt },
      data: {
        currentStep: input.step,
        payload: { ...partial.data, websiteUrl: website?.href ?? "" },
      },
      select: { updatedAt: true },
    })
  })
  if (!saved) return duplicateWebsiteError
  if ("error" in saved) return saved
  if (!saved.length) return { error: draftChangedMessage }
  refreshDraftLists()
  await removeUnusedProductImages(
    user.clerkId,
    draft.productId,
    previous,
    partial.data,
  )
  return { success: true, updatedAt: saved[0].updatedAt.toISOString() }
}

export async function publishProductDraftAction(input: {
  draftId: string
  expectedUpdatedAt: string
  values: Record<string, unknown>
}) {
  const result = await createProductAction(input)
  if ("success" in result) refreshDraftLists()
  return result
}

export async function getRecentMemberDrafts() {
  const { user } = await getCurrentDraftUser()
  if (!user) return []
  const drafts = await prisma.productDraft.findMany({
    where: { userId: user.id, mode: "member" },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    take: 4,
    select: { id: true, payload: true, updatedAt: true, currentStep: true },
  })
  return drafts.map(({ id, payload, updatedAt, currentStep }) => {
    return {
      id,
      step: isProductDraftStep(currentStep)
        ? currentStep
        : ("configuration" as const),
      title: draftTitle(payload),
      updated: updatedAt.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
        timeZone: "UTC",
      }),
    }
  })
}

export async function deleteProductDraftAction(
  draftId: string,
  exitEditor = false,
) {
  const { error, user } = await getCurrentDraftUser()
  if (!user) return { error }
  const missing = { error: "This draft is no longer available." }
  if (typeof draftId !== "string" || !draftId.trim()) return missing
  let removed
  try {
    removed = await prisma.productDraft.delete({
      where: { id: draftId, userId: user.id, mode: "member" },
      select: { productId: true },
    })
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2025"
    )
      return missing
    return { error: "Couldn’t delete the draft. Please try again." }
  }
  const { productId } = removed
  // Older drafts could remain after conversion. Never delete a live listing’s files.
  if (/^prod_[a-zA-Z0-9_-]+$/.test(productId)) {
    try {
      const listing = await prisma.product.findUnique({
        where: { id: productId },
        select: { id: true },
      })
      if (!listing)
        await deleteBlobPrefix(`${user.clerkId}/products/${productId}/`)
    } catch {
      console.warn("Couldn’t remove uploaded files for discarded draft", {
        draftId,
      })
    }
  }
  refreshDraftLists()
  if (exitEditor) redirect(MEMBER_PRODUCTS_ADD_PATH, RedirectType.replace)
  return { error: null }
}
