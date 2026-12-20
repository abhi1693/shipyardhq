"use server"
import { handleSubmission } from "@/lib/server/commerce/fulfillment"
import { memberProductSubmissionsPath } from "@/lib/routes"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { commerceMember } from "@/lib/server/commerce/access"
import { saveOffer } from "@/lib/server/commerce/checkout"
import { CommerceError } from "@/lib/server/commerce/ledger"
import { decideAd, scheduleAd } from "@/lib/server/commerce/scheduling"

function issue(e: unknown) {
  if (e instanceof CommerceError) return e.message
  console.error(
    "[commerce] Request failed",
    e instanceof Error ? e.name : "Unknown error",
  )
  return "We couldn’t complete this request. Please refresh and try again."
}
function refresh() {
  for (const path of [
    "/member/purchases",
    "/member/campaigns",
    "/member/admin/commerce",
    "/advertise",
  ])
    revalidatePath(path)
}

export async function requestPlacement(value: unknown) {
  const user = await commerceMember()
  try {
    const id = await scheduleAd(user.id, value)
    refresh()
    return { id }
  } catch (e) {
    return { error: issue(e) }
  }
}
export async function changePlacement(
  id: string,
  action: "approve" | "decline" | "cancel",
  note: string,
) {
  if (
    !z.enum(["approve", "decline", "cancel"]).safeParse(action).success ||
    typeof note !== "string" ||
    typeof id !== "string"
  )
    return "Invalid decision."
  const user = await commerceMember(action !== "cancel")
  try {
    await decideAd(user.id, id, action, note)
    refresh()
    return ""
  } catch (e) {
    return issue(e)
  }
}
export async function editOffer(input: unknown) {
  const user = await commerceMember(true)
  try {
    await saveOffer(user.id, input)
    refresh()
    return ""
  } catch (e) {
    return issue(e)
  }
}

export async function processDirectory(input: unknown) {
  const actor = await commerceMember(true)
  try {
    const slug = await handleSubmission(actor.id, input)
    refresh()
    revalidatePath(memberProductSubmissionsPath(slug))
    return ""
  } catch (e) {
    return issue(e)
  }
}
