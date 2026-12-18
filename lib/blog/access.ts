import { auth } from "@clerk/nextjs/server"
import { notFound } from "next/navigation"
import { loadActiveUser } from "@/lib/server/userStatus"
export async function blogMember() {
  const { userId } = await auth.protect()
  const user = await loadActiveUser(userId)
  if (!user) notFound()
  return {
    id: user.id,
    reviewer:
      process.env.BLOG_REVIEWER_CLERK_IDS?.split(",")
        .map((s) => s.trim())
        .includes(userId) ?? false,
  }
}
