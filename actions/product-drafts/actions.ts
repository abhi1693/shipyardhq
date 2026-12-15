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
  duplicateWebsiteError,
  findMemberDraftForWebsite,
  parseProductWebsite,
  withAvailableProductWebsite,
} from "@/lib/server/productWebsite"
import prisma from "@/lib/prisma"
import { deleteBlobPrefix } from "@/lib/blob"
import {
  mergeDraftPayload,
  isProductDraftStep,
  productDraftStepSchemas,
  type ProductDraftMode,
  type ProductDraftStep,
} from "@/lib/productWizard/draft"
import { toCreateFormData } from "@/lib/productWizard/mappers"
import {
  addProductSchema,
  type ProductWizardInputAdd,
} from "@/lib/productWizard/schema"
import {
  getActiveUserByClerkId,
  INACTIVE_ACCOUNT_MESSAGE,
} from "@/lib/server/userStatus"

function refreshDraftLists() {
  revalidatePath(MEMBER_PRODUCTS_PATH)
  revalidatePath(MEMBER_OVERVIEW_PATH)
  revalidatePath(MEMBER_PRODUCTS_ADD_PATH)
}

function stripUndefined(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripUndefined)
  }
  if (!value || typeof value !== "object") {
    return value
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([, entry]) => entry !== undefined)
      .map(([key, entry]) => [key, stripUndefined(entry)]),
  )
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
  step: ProductDraftStep
  values: Record<string, unknown>
  validate?: boolean
}) {
  const { error, user } = await getCurrentDraftUser()
  if (error || !user) return { error }

  const draft = await prisma.productDraft.findFirst({
    where: { id: input.draftId, userId: user.id },
    select: { id: true, mode: true, payload: true },
  })
  if (!draft) return { error: "Draft not found" }

  const merged = {
    ...mergeDraftPayload(draft.payload),
    ...input.values,
  }
  if (input.validate !== false) {
    const stepSchema = productDraftStepSchemas[input.step]
    const parsed = stepSchema.safeParse(merged)
    if (!parsed.success) {
      return {
        error: "Fix the highlighted fields to continue.",
        fieldErrors: Object.fromEntries(
          parsed.error.issues.map((issue) => [
            issue.path.join("."),
            issue.message,
          ]),
        ),
      }
    }
  }

  const { website, error: websiteError } = parseProductWebsite(
    merged.websiteUrl,
  )
  if (merged.websiteUrl && websiteError) {
    return { error: websiteError, fieldErrors: { websiteUrl: websiteError } }
  }
  const saved = await withAvailableProductWebsite(website, (tx) =>
    tx.productDraft.update({
      where: { id: input.draftId, userId: user.id },
      data: {
        currentStep: input.step,
        payload: stripUndefined(merged) as any,
      },
      select: { id: true },
    }),
  )
  if (!saved) return duplicateWebsiteError
  refreshDraftLists()
  return { success: true }
}

export async function publishProductDraftAction(input: {
  draftId: string
  values: Record<string, unknown>
}) {
  const { error, user } = await getCurrentDraftUser()
  if (error || !user) return { error }

  const draft = await prisma.productDraft.findFirst({
    where: { id: input.draftId, userId: user.id },
    select: {
      id: true,
      productId: true,
      mode: true,
      payload: true,
    },
  })
  if (!draft) return { error: "Draft not found" }

  const nextStatus = "draft"
  const merged = {
    ...mergeDraftPayload(draft.payload),
    ...input.values,
    status: nextStatus,
  }

  const parsed = addProductSchema.safeParse(merged)
  if (!parsed.success) {
    return {
      error: "Fix the highlighted fields before publishing.",
      fieldErrors: Object.fromEntries(
        parsed.error.issues.map((issue) => [
          issue.path.join("."),
          issue.message,
        ]),
      ),
    }
  }

  const values = parsed.data as ProductWizardInputAdd

  const fd = toCreateFormData(
    { ...values, status: nextStatus },
    user.id,
    draft.productId,
  )
  const result = await createProductAction(fd)
  if ((result as any)?.error) return result as any

  await prisma.productDraft.delete({ where: { id: draft.id } }).catch(() => {})
  refreshDraftLists()
  return result as any
}

export async function getMemberDrafts(scope: "recent" | "all") {
  const { user } = await getCurrentDraftUser()
  if (!user) return []
  const recent = scope === "recent"
  const drafts = await prisma.productDraft.findMany({
    where: {
      userId: user.id,
      mode: "member",
      ...(recent && {
        updatedAt: { gt: prisma.productDraft.fields.createdAt },
      }),
    },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    ...(recent && { take: 4 }),
    select: { id: true, payload: true, updatedAt: true, currentStep: true },
  })
  return drafts.map(({ id, payload, updatedAt, currentStep }) => {
    const { websiteUrl, name } = mergeDraftPayload(payload)
    const domain =
      typeof websiteUrl === "string" ? URL.parse(websiteUrl)?.hostname : ""
    return {
      id,
      step: isProductDraftStep(currentStep)
        ? currentStep
        : ("configuration" as const),
      title:
        typeof name === "string" && name.trim()
          ? name
          : domain || "Untitled product",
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
