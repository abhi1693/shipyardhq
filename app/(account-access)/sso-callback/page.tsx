import { AuthenticateWithRedirectCallback, ClerkFailed } from "@clerk/nextjs"
import { headers } from "next/headers"
import Link from "next/link"
import { Suspense } from "react"
import { SkeletonLine, SkeletonRegion } from "@/components/atoms/skeleton"
import AuthViewShell from "@/components/layout/AuthViewShell"
import {
  resolveRedirectUrl,
  type AuthRedirectSearchParams,
} from "@/lib/auth/redirect"
import { MEMBER_OVERVIEW_PATH } from "@/lib/routes"

async function Callback({
  searchParams,
}: {
  searchParams: Promise<AuthRedirectSearchParams>
}) {
  const destination =
    resolveRedirectUrl(await searchParams, (await headers()).get("host")) ??
    MEMBER_OVERVIEW_PATH
  const query = "?" + new URLSearchParams({ redirect_url: destination })
  const login = "/login" + query
  const register = "/register" + query
  return (
    <AuthViewShell
      mode="login"
      title="Completing sign-in"
      description="You’ll be redirected when your sign-in is complete."
    >
      <div id="clerk-captcha" />
      <AuthenticateWithRedirectCallback
        transferable
        signInUrl={login}
        signUpUrl={register}
        firstFactorUrl={login}
        secondFactorUrl={login}
        resetPasswordUrl={login}
        continueSignUpUrl={register}
        signInFallbackRedirectUrl={destination}
        signUpFallbackRedirectUrl={destination}
      />
      <ClerkFailed>
        <p role="alert">The sign-in service couldn’t load.</p>
      </ClerkFailed>
      <Link href={login} className="access-action">
        Return to sign in
      </Link>
    </AuthViewShell>
  )
}

function CallbackLoading() {
  return (
    <AuthViewShell
      mode="login"
      title="Completing sign-in"
      description="You’ll be redirected when your sign-in is complete."
    >
      <SkeletonRegion label="Loading sign-in">
        <SkeletonLine className="w-28 text-sm" />
      </SkeletonRegion>
    </AuthViewShell>
  )
}

export default function SsoCallbackPage(props: {
  searchParams: Promise<AuthRedirectSearchParams>
}) {
  return (
    <Suspense fallback={<CallbackLoading />}>
      <Callback {...props} />
    </Suspense>
  )
}
