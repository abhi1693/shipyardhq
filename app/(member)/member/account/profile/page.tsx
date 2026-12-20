import { connection } from "next/server"
import { auth } from "@clerk/nextjs/server"

import MemberAccountProfile from "@/components/pages/MemberAccountProfile"
import { buildPageMetadata } from "@/lib/metadata"
import { requireSyncedMember } from "@/lib/server/syncUserFromClerk"

export const metadata = buildPageMetadata({
  title: "Account Profile",
})

export default async function Page() {
  await connection()
  const { userId } = await auth.protect()
  const profile = await requireSyncedMember(userId)

  return (
    <MemberAccountProfile
      profile={{
        email: profile.email,
        role: profile.role,
        createdAt: profile.createdAt.toISOString(),
      }}
    />
  )
}
