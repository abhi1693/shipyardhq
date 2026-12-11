import { auth } from "@clerk/nextjs/server"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { Suspense, type ComponentType } from "react"

import Providers from "@/components/layout/providers"
import {
  resolveRedirectUrl,
  type AuthRedirectSearchParams,
} from "@/lib/auth/redirect"
import { MEMBER_BASE_PATH } from "@/lib/routes"

export type SignedOutPageProps = {
  searchParams?: Promise<AuthRedirectSearchParams>
}
type Props = SignedOutPageProps & {
  panel: ComponentType<{ redirectUrl?: string }>
}

async function SignedOutContent({ searchParams, panel: Panel }: Props) {
  await connection()
  const [params, headerList, session] = await Promise.all([
    searchParams,
    headers(),
    auth(),
  ])
  const redirectUrl = resolveRedirectUrl(params, headerList.get("host"))
  if (session.userId) redirect(redirectUrl ?? MEMBER_BASE_PATH)
  return (
    <Providers>
      <Panel redirectUrl={redirectUrl} />
    </Providers>
  )
}

export function SignedOutPage(props: Props) {
  return (
    <Suspense fallback={null}>
      <SignedOutContent {...props} />
    </Suspense>
  )
}
