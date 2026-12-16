import { auth } from "@clerk/nextjs/server"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { Suspense, type ComponentType } from "react"

import { AuthLoadingPanel } from "@/components/organisms/AuthLoadingPanel"
import { AuthSessionTaskPanel } from "@/components/organisms/AuthSessionTaskPanel"
import {
  resolveRedirectUrl,
  type AuthRedirectSearchParams,
} from "@/lib/auth/redirect"
import { MEMBER_OVERVIEW_PATH } from "@/lib/routes"

export type SignedOutPageProps = {
  searchParams?: Promise<AuthRedirectSearchParams>
}
type Props = SignedOutPageProps & {
  mode: "login" | "register"
  panel: ComponentType<{ redirectUrl?: string }>
}

async function SignedOutContent({ searchParams, panel: Panel }: Props) {
  await connection()
  const [params, headerList, session] = await Promise.all([
    searchParams,
    headers(),
    auth({ treatPendingAsSignedOut: false }),
  ])
  const redirectUrl = resolveRedirectUrl(params, headerList.get("host"))
  if (session.sessionStatus === "pending")
    return <AuthSessionTaskPanel redirectUrl={redirectUrl} />
  if (session.userId) redirect(redirectUrl ?? MEMBER_OVERVIEW_PATH)
  return <Panel redirectUrl={redirectUrl} />
}

export function SignedOutPage(props: Props) {
  return (
    <Suspense fallback={<AuthLoadingPanel mode={props.mode} />}>
      <SignedOutContent {...props} />
    </Suspense>
  )
}
