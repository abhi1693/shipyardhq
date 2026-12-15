import { auth } from "@clerk/nextjs/server"
import { notFound, redirect } from "next/navigation"

import prisma from "@/lib/prisma"
import { memberProductsStatusPath } from "@/lib/routes"
import { getActiveUserByClerkId } from "@/lib/server/userStatus"
export type ManageableProductSummary = {
  id: string
  name: string
  slug: string
  userId: string
  hasSubscription: boolean
}

type ActiveUser = NonNullable<
  Awaited<ReturnType<typeof getActiveUserByClerkId>>
>

type RequireOptions = {
  unauthorizedRedirect?: string | null
  missingRedirect?: string | null
  includeBilling?: boolean
}

function handleMissing(redirectPath: string | null | undefined): never {
  if (redirectPath === null) {
    notFound()
  }
  if (redirectPath) {
    redirect(redirectPath)
  }
  notFound()
}

function handleUnauthorized(redirectPath: string | null | undefined): never {
  if (redirectPath === null) {
    notFound()
  }
  redirect(redirectPath ?? memberProductsStatusPath("unauthorized"))
}

export async function requireManageableProduct(
  slug: string,
  options: RequireOptions = {},
): Promise<{ product: ManageableProductSummary; currentUser: ActiveUser }> {
  const { unauthorizedRedirect, missingRedirect } = options

  const { userId: clerkId } = await auth()
  if (!clerkId) {
    handleUnauthorized(unauthorizedRedirect)
  }

  const currentUser = await getActiveUserByClerkId(clerkId)
  if (!currentUser) {
    handleUnauthorized(unauthorizedRedirect)
  }

  const product = await prisma.product.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      userId: true,
      subscriptionId: true,
      _count: options.includeBilling
        ? {
            select: {
              planGrants: {
                where: { source: "dodo_subscription", status: "active" },
              },
            },
          }
        : false,
    },
  })

  if (!product) {
    handleMissing(missingRedirect)
  }

  if (product.userId !== currentUser.id)
    handleUnauthorized(unauthorizedRedirect)
  const { subscriptionId, _count, ...summary } = product
  return {
    product: {
      ...summary,
      hasSubscription: Boolean(subscriptionId || _count?.planGrants),
    },
    currentUser,
  }
}
