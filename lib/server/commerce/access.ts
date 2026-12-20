import "server-only"
import { auth } from "@clerk/nextjs/server"
import { notFound } from "next/navigation"
import { loadActiveUser } from "@/lib/server/userStatus"

export async function commerceMember(admin = false) {
  const { userId } = await auth.protect()
  const member = await loadActiveUser(userId)
  if (!member?.onboardedAt || (admin && member.role !== "admin")) notFound()
  return member
}
