"use server"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"
import { getActiveUserByClerkId } from "@/lib/server/userStatus"
import { beginRelaunchCheckout } from "@/lib/server/relaunchCheckout"
import { changeLaunchDate } from "@/lib/server/productLaunches"
import { refreshProductPlanGrantCaches } from "@/lib/server/productPlanGrantCache"
import { purchaseErrorMessage } from "@/lib/pricing/checkout"
import { isLaunchDay } from "@/lib/products/launch"
import {
  MEMBER_OVERVIEW_PATH,
  MEMBER_PRODUCTS_PATH,
  memberProductPath,
} from "@/lib/routes"

export async function updateProductLaunch(
  productId: string,
  previous: string | null,
  day: string | null,
) {
  if (
    typeof productId !== "string" ||
    !productId ||
    productId.length > 128 ||
    (previous !== null && !isLaunchDay(previous)) ||
    (day !== null && !isLaunchDay(day)) ||
    (!previous && !day)
  )
    return { error: purchaseErrorMessage("invalid_launch_date") }
  const { userId } = await auth()
  const user = userId && (await getActiveUserByClerkId(userId))
  if (!user) return { error: "Sign in again to continue." }
  const result = await changeLaunchDate({
    productId,
    userId: user.id,
    previous,
    day,
  }).catch(() => ({
    error: "launch_changed" as const,
  }))
  if (result.error) return { error: purchaseErrorMessage(result.error) }
  if (result.launched) {
    await refreshProductPlanGrantCaches(
      productId,
      "member.product.launched",
    ).catch(() => {
      console.error("Could not refresh the launched product", { productId })
    })
  }
  revalidatePath(memberProductPath(result.slug))
  revalidatePath(MEMBER_PRODUCTS_PATH)
  revalidatePath(MEMBER_OVERVIEW_PATH)
  return { error: null }
}

export async function checkoutProductRelaunch(
  productId: string,
  day: string,
  price: number,
) {
  if (
    typeof productId !== "string" ||
    !productId ||
    productId.length > 128 ||
    !isLaunchDay(day) ||
    !Number.isSafeInteger(price) ||
    price <= 0
  )
    return { error: purchaseErrorMessage("invalid_launch_date") }
  const { userId } = await auth()
  const user = userId && (await getActiveUserByClerkId(userId))
  if (!user) return { error: "Sign in again to continue." }
  const result = await beginRelaunchCheckout(user, productId, day, price).catch(
    () => {
      console.error("Could not start relaunch checkout", { productId })
      return { error: "checkout_init_failed" }
    },
  )
  if ("error" in result) return { error: purchaseErrorMessage(result.error) }
  return result
}
