"use server"

import { auth } from "@clerk/nextjs/server"
import prisma from "@/lib/prisma"
import { dispatchEventAsync } from "@/lib/server/events"
import "@/lib/server/badges" // register badge listeners
import { deleteBlobPrefix } from "@/lib/blob"
import "@/lib/server/plans" // register default-plan listeners
import { Prisma } from "@/lib/vendor/prisma/client"
import { slugify } from "@/lib/utils"
import {
  draftVerificationTxt,
  generateVerificationTxtFromWebsite,
} from "@/lib/products/verification"
import {
  revalidateCategory,
  revalidateCategories,
  revalidateLeaderboard,
  revalidateMonthlyLeaderboard,
  revalidateProduct,
  revalidateProducts,
  revalidateAlternativeProduct,
  revalidateAlternativeProducts,
} from "@/lib/cache/revalidate"
import { getDefaultPlanWithFeatures } from "@/lib/server/planDefaults"
import {
  getActiveUserByClerkId,
  INACTIVE_ACCOUNT_MESSAGE,
} from "@/lib/server/userStatus"
import { getRootDomain } from "@/lib/domain"
import { productForEditWizardSelect } from "@/types/product-wizard"
import { invalidateHistoricalPeriodicLeaderboardCache } from "@/actions/public/leaderboard/actions"
import { refreshHomepageFeedCache } from "@/lib/server/homepage/feed"
import { invalidateSearchSuggestionsCache } from "@/lib/server/search/suggestions-cache"
import { invalidateProductAnalyticsRecordCache } from "@/lib/server/analytics/productAnalytics"
import { resolveTxtRecords } from "@/lib/server/dns"
import { isStandalonePlacementPlan } from "@/lib/constants"
import { resolveEffectivePlanGrant } from "@/lib/products/effective-plan-grants"
import {
  cleanWebsiteUrlInput,
  parseKeywords,
  coercePricing,
} from "@/lib/productWizard/transform"
import { removeUnusedProductImages } from "@/lib/server/productImages"
import { getInitialValuesFromProduct } from "@/lib/productWizard/mappers"
import { readProductForm } from "@/lib/productWizard/submission"
import {
  mergeDraftPayload,
  draftChangedMessage,
} from "@/lib/productWizard/draft"
import {
  addProductSchema,
  fieldErrors,
  schemaForProductEdit,
  type ProductWizardInputEdit,
  type ProductWizardInputAdd,
} from "@/lib/productWizard/schema"
import {
  conflictingMemberDraft,
  duplicateWebsiteError,
  parseProductWebsite,
  withAvailableProductWebsite,
} from "@/lib/server/productWebsite"

async function refreshHomepageFeedCacheAfterProductChange(
  reason: string,
  productId?: string,
) {
  try {
    return await refreshHomepageFeedCache()
  } catch (error) {
    console.error(
      "Failed to refresh homepage feed cache after product change",
      {
        reason,
        productId,
        error,
      },
    )
    return null
  }
}

async function invalidateSearchSuggestionsAfterProductChange(
  reason: string,
  productId?: string,
) {
  try {
    return await invalidateSearchSuggestionsCache(reason)
  } catch (error) {
    console.error(
      "Failed to invalidate search suggestions after product change",
      {
        reason,
        productId,
        error,
      },
    )
    return null
  }
}

async function invalidateProductAnalyticsAfterProductChange(
  reason: string,
  productId?: string,
) {
  if (!productId) return null

  try {
    return await invalidateProductAnalyticsRecordCache(productId, reason)
  } catch (error) {
    console.error(
      "Failed to invalidate product analytics after product change",
      {
        reason,
        productId,
        error,
      },
    )
    return null
  }
}

async function generateUniqueSlug(base: string): Promise<string> {
  const clean = slugify(base)
  if (!clean) return `product-${Math.random().toString(36).slice(2, 6)}`
  let candidate = clean
  let i = 2
  // Loop until unique
  // Note: findUnique is faster when exact, but loop is simple here
  while (true) {
    const existing = await prisma.product.findUnique({
      where: { slug: candidate },
      select: { id: true },
    })
    if (!existing) return candidate
    candidate = `${clean}-${i++}`
  }
}

export async function getProductById(id: string, by: "id" | "slug" = "id") {
  const { userId } = await auth.protect()
  const currentUser = await getActiveUserByClerkId(userId)
  if (!currentUser) return null

  try {
    const now = new Date()
    const product = await prisma.product.findUnique({
      where: {
        ...(by === "slug" ? { slug: id } : { id }),
        userId: currentUser.id,
      },
      select: {
        id: true,
        slug: true,
        name: true,
        tagline: true,
        description: true,
        websiteUrl: true,
        type: true,
        platforms: true,
        pricingModel: true,
        keywords: true,
        status: true,
        publishedAt: true,
        logo: true,
        bannerImage: true,
        category: { select: { name: true } },
        analytics: { select: { websiteClicks: true } },
        subscriptionId: true,
        _count: {
          select: {
            planGrants: {
              where: { source: "dodo_subscription", status: "active" },
            },
          },
        },
        verification: {
          select: { isVerified: true, verificationTxt: true, verifiedAt: true },
        },
        ProductMedia: {
          select: { id: true, imageUrl: true, altText: true },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        },
        planGrants: {
          where: {
            status: "active",
            startsAt: { lte: now },
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          },
          select: {
            id: true,
            source: true,
            expiresAt: true,
            startsAt: true,
            createdAt: true,
            plan: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                type: true,
                isDefault: true,
                assignments: {
                  select: { enabled: true, feature: { select: { key: true } } },
                },
              },
            },
          },
        },
      },
    })
    if (!product) return null

    const { planGrants, subscriptionId, _count, ...productRecord } = product
    const sponsorships = planGrants.filter(({ plan }) =>
      isStandalonePlacementPlan(plan.slug),
    )
    const effectiveGrant = resolveEffectivePlanGrant(
      planGrants.filter(({ plan }) => !isStandalonePlacementPlan(plan.slug)),
    )
    const defaultPlan = effectiveGrant
      ? null
      : await getDefaultPlanWithFeatures()
    return {
      ...productRecord,
      hasSubscription: Boolean(subscriptionId || _count.planGrants),
      planExpiresAt: effectiveGrant?.expiresAt,
      sponsorships: sponsorships.map(({ id, plan, expiresAt }) => ({
        id,
        name: plan.name,
        type: plan.type,
        expiresAt,
      })),
      plan: effectiveGrant?.plan ?? defaultPlan ?? null,
    }
  } catch (error) {
    console.error("Error fetching product by ID:", error)
    throw new Error("Failed to fetch product")
  }
}

export async function getProductForEditWizard(
  id: string,
  by: "id" | "slug" = "id",
) {
  const { userId } = await auth.protect()
  const currentUser = await getActiveUserByClerkId(userId)
  if (!currentUser) return null

  try {
    return await prisma.product.findUnique({
      where: {
        ...(by === "slug" ? { slug: id } : { id }),
        userId: currentUser.id,
      },
      select: productForEditWizardSelect,
    })
  } catch (error) {
    console.error("Error fetching product for wizard:", error)
    throw new Error("Failed to fetch product")
  }
}

type NewProduct =
  | FormData
  | {
      draftId: string
      expectedUpdatedAt: string
      values: Record<string, unknown>
    }
type CreateResult =
  | { success: true; productId: string; slug: string }
  | {
      error: string
      fieldErrors?: Record<string, string>
      existingDraftId?: string
    }

export async function createProductAction(
  input: NewProduct,
): Promise<CreateResult> {
  const { userId: clerkId } = await auth()
  if (!clerkId) return { error: "Unauthenticated" }
  const currentUser = await getActiveUserByClerkId(clerkId)
  if (!currentUser) return { error: INACTIVE_ACCOUNT_MESSAGE }
  const userId = currentUser.id
  let draft: { id: string; productId: string; updatedAt: Date } | null = null
  let previousWebsiteUrl: string | undefined
  let listing: ProductWizardInputAdd

  if (input instanceof FormData) {
    const requestedId = input.get("userId")
    if (requestedId && requestedId !== userId)
      return { error: "You can only create products for your own account." }
    const parsed = readProductForm(input)
    if (!parsed.values) return parsed
    listing = parsed.values
  } else {
    if (
      !input ||
      typeof input.draftId !== "string" ||
      !input.draftId ||
      !input.values ||
      typeof input.values !== "object" ||
      Array.isArray(input.values)
    )
      return { error: "Choose an existing draft to continue." }
    const owned = await prisma.productDraft.findUnique({
      where: { id: input.draftId, userId, mode: "member" },
      select: { id: true, productId: true, payload: true, updatedAt: true },
    })
    if (!owned) return { error: "This draft is no longer available." }
    if (input.expectedUpdatedAt !== owned.updatedAt.toISOString())
      return { error: draftChangedMessage }
    draft = owned
    const previous = mergeDraftPayload(owned.payload)
    previousWebsiteUrl = previous.websiteUrl
    const parsed = addProductSchema.safeParse({
      ...previous,
      ...input.values,
      status: "draft",
    })
    if (!parsed.success)
      return {
        error: "Check the highlighted fields.",
        fieldErrors: fieldErrors(parsed.error.issues),
      }
    listing = parsed.data
  }

  const { website, error } = parseProductWebsite(listing.websiteUrl)
  if (!website) return { error, fieldErrors: { websiteUrl: error } }
  const websiteUrl = cleanWebsiteUrlInput(website.href)
  const {
    name,
    tagline,
    description,
    logo,
    categoryIds: uniqueCategoryIds,
    type,
    pricingModel,
    startingPriceCents,
    currencyCode,
    platforms,
    bannerImage,
    githubUrl,
    twitterUrl,
    videoUrl,
    contactEmail,
    utmCampaign,
    alternativeIds: uniqueAlternativeIds,
    galleryMedia: uniqueGalleryMediaUrls,
  } = coercePricing(listing)
  const keywords = parseKeywords(listing.keywordsText)
  try {
    const finalSlug = await generateUniqueSlug(name)
    const verificationTxt = draftVerificationTxt(
      websiteUrl,
      listing.verificationExpectedTxt,
    )
    const domain = getRootDomain(websiteUrl)
    // Verification is optional. A DNS outage must not prevent publication.
    const initialVerified = domain
      ? await hasVerificationRecord(domain, verificationTxt).catch(() => false)
      : false

    const createArgs = {
      data: {
        id: draft?.productId,
        name,
        slug: finalSlug,
        tagline,
        description,
        websiteUrl,
        logo,
        categoryId: uniqueCategoryIds[0],
        userId,
        type,
        pricingModel,
        status: "draft",
        publishedAt: null,
        startingPriceCents,
        currencyCode,
        bannerImage: bannerImage || null,
        keywords,
        platforms,
        categories: {
          create: uniqueCategoryIds.map((nextCategoryId) => ({
            categoryId: nextCategoryId,
          })),
        },
        ProductMedia: uniqueGalleryMediaUrls.length
          ? {
              create: uniqueGalleryMediaUrls.map((imageUrl) => ({
                imageUrl,
              })),
            }
          : undefined,
        metadata: {
          create: {
            githubUrl,
            twitterUrl,
            videoUrl,
            contactEmail,
            utmCampaign: utmCampaign || undefined,
          },
        },
        analytics: {
          create: {},
        },
        verification: {
          create: {
            verificationTxt,
            isVerified: initialVerified,
            verifiedAt: initialVerified ? new Date() : null,
          },
        },
        alternatives: uniqueAlternativeIds.length
          ? {
              connect: uniqueAlternativeIds.map((altId) => ({ id: altId })),
            }
          : undefined,
      },
    } satisfies Prisma.ProductCreateArgs
    const created = await withAvailableProductWebsite(website, async (tx) => {
      const conflict = await conflictingMemberDraft(
        tx,
        userId,
        website,
        previousWebsiteUrl,
      )
      if (conflict) return conflict
      // Leave a recoverable draft if either half of the conversion fails.
      if (draft)
        await tx.productDraft.delete({
          where: {
            id: draft.id,
            userId,
            mode: "member",
            updatedAt: draft.updatedAt,
          },
          select: { id: true },
        })
      return tx.product.create({
        ...createArgs,
        select: { id: true, slug: true },
      })
    })
    if (!created) return duplicateWebsiteError
    if ("error" in created) return created
    // Fire domain event for listeners (e.g., auto badges) without blocking the response
    dispatchEventAsync(
      "product.created",
      { productId: created.id },
      { context: { productId: created.id } },
    )

    const sideEffects: Promise<unknown>[] = [
      // Invalidate public caches affected by a new product
      Promise.resolve().then(() => revalidateProducts()),
      Promise.resolve().then(() => revalidateLeaderboard()),
      refreshHomepageFeedCacheAfterProductChange("product.created", created.id),
      invalidateSearchSuggestionsAfterProductChange(
        "product.created",
        created.id,
      ),
      invalidateProductAnalyticsAfterProductChange(
        "product.created",
        created.id,
      ),
    ]
    uniqueCategoryIds.forEach((nextCategoryId) => {
      sideEffects.push(
        Promise.resolve().then(() => revalidateCategory(nextCategoryId)),
      )
    })

    if (uniqueAlternativeIds.length) {
      sideEffects.push(
        Promise.resolve().then(() => revalidateAlternativeProducts()),
      )
      uniqueAlternativeIds.forEach((altId) => {
        sideEffects.push(
          Promise.resolve().then(() => revalidateAlternativeProduct(altId)),
        )
      })
    }

    const results = await Promise.allSettled(sideEffects)
    const failures = results.filter(
      (result): result is PromiseRejectedResult => result.status === "rejected",
    )

    if (failures.length) {
      console.error("Product created but follow-up tasks failed", {
        productId: created.id,
        reasons: failures.map((failure) => failure.reason),
      })
    }

    return { success: true, productId: created.id, slug: created.slug }
  } catch (error) {
    return productSaveError(error)
  }
}

function productSaveError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002")
      return { error: "This listing already exists. Open it from Products." }
    if (
      error.code === "P2003" ||
      error.code === "P2025" ||
      error.code === "P2018"
    )
      return {
        error:
          "This listing or one of its choices changed. Refresh the page and check your selections.",
      }
  }
  console.error("Could not save product", error)
  return { error: "Couldn’t save your product. Please try again." }
}

type ProductChanges = Pick<
  ProductWizardInputEdit,
  | "name"
  | "categoryId"
  | "tagline"
  | "description"
  | "websiteUrl"
  | "logo"
  | "type"
  | "pricingModel"
> &
  Partial<Omit<ProductWizardInputEdit, "utmCampaign">> & {
    slug?: string
    utmCampaign?: string | null
    expectedUpdatedAt?: string
  }

function sameChoices(a: string[], b: string[]) {
  return a.length === b.length && a.every((id) => b.includes(id))
}

export async function updateProductAction(id: string, data: ProductChanges) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return { error: "Unauthenticated" }
  const currentUser = await getActiveUserByClerkId(clerkId)
  if (!currentUser) return { error: INACTIVE_ACCOUNT_MESSAGE }
  if (
    typeof id !== "string" ||
    !id ||
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  )
    return { error: "Enter valid listing details." }

  const owner = { id, userId: currentUser.id }
  const current = await prisma.product.findUnique({
    where: owner,
    select: productForEditWizardSelect,
  })
  if (!current) return { error: "Product not found." }
  if (
    data.expectedUpdatedAt !== undefined &&
    data.expectedUpdatedAt !== current.updatedAt.toISOString()
  )
    return {
      error:
        "Someone else saved this listing. Refresh to see their changes before editing.",
    }
  if (
    data.websiteUrl !== current.websiteUrl ||
    (data.slug !== undefined && data.slug !== current.slug)
  )
    return {
      error: "The website and listing address can’t be changed after creation.",
    }
  if (data.status !== undefined && data.status !== current.status)
    return { error: "Members cannot change product status." }

  const previous = getInitialValuesFromProduct(current)
  const parsed = schemaForProductEdit(previous).safeParse({
    ...previous,
    ...data,
    categoryIds:
      data.categoryIds === undefined
        ? data.categoryId === current.categoryId
          ? previous.categoryIds
          : [data.categoryId]
        : data.categoryIds,
    utmCampaign:
      data.utmCampaign === undefined
        ? previous.utmCampaign
        : (data.utmCampaign ?? ""),
  })
  if (!parsed.success)
    return {
      error: "Review the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error.issues),
    }
  const values = coercePricing(parsed.data)
  const {
    name,
    tagline,
    description,
    logo,
    bannerImage,
    type,
    pricingModel,
    startingPriceCents,
    currencyCode,
    keywordsText,
    platforms,
    categoryIds,
    alternativeIds,
    galleryMedia,
  } = values
  const categoriesChanged = !sameChoices(previous.categoryIds, categoryIds)
  const alternativesChanged = !sameChoices(
    previous.alternativeIds,
    alternativeIds,
  )
  const added = galleryMedia.filter(
    (url) => !previous.galleryMedia.includes(url),
  )
  const removed =
    current.ProductMedia?.filter(
      (media) => !galleryMedia.includes(media.imageUrl),
    ) ?? []
  const campaign = values.utmCampaign || null
  const campaignChanged = campaign !== (current.metadata?.utmCampaign ?? null)
  const metadata = {
    githubUrl: values.githubUrl || null,
    twitterUrl: values.twitterUrl || null,
    videoUrl: values.videoUrl || null,
    contactEmail: values.contactEmail || null,
    utmCampaign: campaignChanged ? campaign : undefined,
  }

  try {
    const updated = await prisma.product.update({
      where: { ...owner, updatedAt: current.updatedAt },
      data: {
        name,
        tagline,
        description,
        logo,
        type,
        pricingModel,
        platforms,
        startingPriceCents: startingPriceCents ?? null,
        currencyCode: currencyCode ?? null,
        bannerImage: bannerImage || null,
        keywords:
          keywordsText === previous.keywordsText
            ? undefined
            : parseKeywords(keywordsText),
        metadata: { upsert: { create: metadata, update: metadata } },
        categoryId:
          previous.categoryIds[0] !== categoryIds[0]
            ? categoryIds[0]
            : undefined,
        categories: categoriesChanged
          ? {
              deleteMany: {},
              create: categoryIds.map((categoryId) => ({ categoryId })),
            }
          : undefined,
        alternatives: alternativesChanged
          ? { set: alternativeIds.map((id) => ({ id })) }
          : undefined,
        ProductMedia:
          added.length || removed.length
            ? {
                deleteMany: removed.length
                  ? { id: { in: removed.map((row) => row.id) } }
                  : undefined,
                create: added.map((imageUrl) => ({ imageUrl })),
              }
            : undefined,
      },
      select: { id: true, slug: true },
    })

    // Expire the archived referral URL before public pages can refill it.
    if (campaignChanged) {
      await invalidateHistoricalPeriodicLeaderboardCache(
        "product.referral-updated",
      )
      revalidateMonthlyLeaderboard()
    }
    dispatchEventAsync(
      "product.updated",
      { productId: id },
      { context: { productId: id } },
    )
    revalidateProduct(id)
    new Set([...previous.categoryIds, ...categoryIds]).forEach((categoryId) =>
      revalidateCategory(categoryId),
    )
    new Set([...previous.alternativeIds, ...alternativeIds]).forEach((altId) =>
      revalidateAlternativeProduct(altId),
    )
    if (alternativesChanged) revalidateAlternativeProducts()
    revalidateLeaderboard()
    await Promise.all([
      removeUnusedProductImages(clerkId, id, previous, values),
      refreshHomepageFeedCacheAfterProductChange("product.updated", id),
      invalidateSearchSuggestionsAfterProductChange("product.updated", id),
      invalidateProductAnalyticsAfterProductChange("product.updated", id),
    ])
    return updated
  } catch (error) {
    return productSaveError(error)
  }
}

export async function deleteProductAction(id: string) {
  try {
    const { userId: clerkId } = await auth()
    if (!clerkId) return { error: "Unauthenticated" }
    const currentUser = await getActiveUserByClerkId(clerkId)
    if (!currentUser) return { error: INACTIVE_ACCOUNT_MESSAGE }

    if (typeof id !== "string" || !id) return { error: "Product not found" }
    // Check ownership in the delete itself. Keep uploads intact if the write fails.
    const result = await prisma.product.delete({
      where: { id, userId: currentUser.id },
      select: { id: true },
    })
    try {
      await deleteBlobPrefix(`${clerkId}/products/${result.id}/`)
    } catch {
      console.warn("Product media cleanup failed", result.id)
    }
    // Fire delete event (badges are cascaded in DB, but listeners may react)
    dispatchEventAsync(
      "product.deleted",
      { productId: id },
      { context: { productId: id } },
    )
    // Invalidate public caches heavily, product removed
    revalidateProducts()
    revalidateCategories()
    revalidateLeaderboard()
    await Promise.allSettled([
      refreshHomepageFeedCacheAfterProductChange("product.deleted", id),
      invalidateSearchSuggestionsAfterProductChange("product.deleted", id),
      invalidateProductAnalyticsAfterProductChange("product.deleted", id),
    ])
    return result
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { error: "Product not found" }
    }
    console.error("Error deleting product:", error)
    return { error: "Failed to delete product" }
  }
}

export async function verifyProductDomainAction(productId: string) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return { error: "Unauthenticated" }
  const currentUser = await getActiveUserByClerkId(clerkId)
  if (!currentUser) return { error: INACTIVE_ACCOUNT_MESSAGE }

  if (typeof productId !== "string" || !productId)
    return { error: "Product not found." }
  const product = await prisma.product.findUnique({
    where: { id: productId, userId: currentUser.id },
    select: {
      websiteUrl: true,
      verification: { select: { verificationTxt: true, isVerified: true } },
    },
  })
  if (!product) return { error: "Product not found." }
  const domain = getRootDomain(product.websiteUrl)
  if (!domain) return { error: "Enter a valid product website first." }

  try {
    const verificationTxt =
      product.verification?.verificationTxt ||
      generateVerificationTxtFromWebsite(product.websiteUrl)
    const matched = await hasVerificationRecord(domain, verificationTxt)
    if (matched || product.verification?.isVerified) {
      const status = {
        isVerified: matched,
        verifiedAt: matched ? new Date() : null,
      }
      await prisma.productVerification.upsert({
        where: { productId },
        create: { productId, verificationTxt, ...status },
        update: status,
        select: { productId: true },
      })
      if (matched !== product.verification?.isVerified)
        revalidateProduct(productId)
    }
    return { success: matched }
  } catch (error: unknown) {
    console.error("DNS verification failed:", error)
    return {
      error:
        "We couldn’t confirm and save the domain status. Try again in a few minutes.",
    }
  }
}

async function hasVerificationRecord(domain: string, expected: string) {
  try {
    const records = await resolveTxtRecords(domain)
    return records.some((parts) => parts.join("").trim() === expected.trim())
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENODATA") return false
    throw error
  }
}

// Only needed when a member changes the website before saving the draft.
export async function getVerificationRecordAction(websiteUrl: string) {
  const { userId } = await auth()
  if (!userId) return null
  const { website } = parseProductWebsite(websiteUrl)
  return website ? draftVerificationTxt(website.href) : null
}

export async function checkDomainTxtAction(
  websiteUrl: string,
  previous?: string,
) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to check DNS." }
  const { website, error } = parseProductWebsite(websiteUrl)
  if (!website) return { error }
  const domain = getRootDomain(website.href)
  if (!domain) return { error: "Enter a valid product website first." }
  if (!(await getActiveUserByClerkId(userId)))
    return { error: INACTIVE_ACCOUNT_MESSAGE }
  try {
    const expected = draftVerificationTxt(website.href, previous)
    return { success: await hasVerificationRecord(domain, expected), expected }
  } catch {
    return { error: "We couldn’t reach DNS. Try again in a few minutes." }
  }
}
