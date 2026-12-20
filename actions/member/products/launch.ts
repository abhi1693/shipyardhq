"use server"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"
import { getActiveUserByClerkId } from "@/lib/server/userStatus"
import { changeLaunchDate } from "@/lib/server/productLaunches"
import { refreshProductCaches } from "@/lib/server/productCache"
import { isLaunchDay } from "@/lib/products/launch"
import { MEMBER_PRODUCTS_PATH, memberProductPath } from "@/lib/routes"

const messages: Record<string, string> = {
  invalid_launch_date: "Choose an available date today or later (UTC).",
  launch_day_taken:
    "This product already launched on that UTC date. Choose a later date.",
  site_already_launched:
    "This site has already launched. Relaunch it from the original listing.",
  listing_unavailable: "This product is unavailable.",
}
function launchErrorMessage(code: string) {
  return (
    messages[code] ??
    "This launch changed. Refresh the product page and try again."
  )
}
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
    return { error: launchErrorMessage("invalid_launch_date") }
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
  if ("error" in result)
    return { error: launchErrorMessage(result.error ?? "launch_changed") }
  if (result.launched) {
    await refreshProductCaches(productId, "member.product.launched").catch(
      () => {
        console.error("Could not refresh the launched product", { productId })
      },
    )
  }
  revalidatePath(memberProductPath(result.slug))
  revalidatePath(MEMBER_PRODUCTS_PATH)
  return { error: null }
}
