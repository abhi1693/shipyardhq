import { AuthenticateWithRedirectCallback } from "@clerk/nextjs"
import { headers } from "next/headers"
import { Suspense } from "react"
import { AuthCallbackStatus } from "@/components/molecules/AuthCallbackStatus"
import AuthViewShell from "@/components/layout/AuthViewShell"
import {
  resolveRedirectUrl,
  type AuthRedirectSearchParams,
} from "@/lib/auth/redirect"
import { MEMBER_PRODUCTS_PATH } from "@/lib/routes"

const pendingLabel = "Confirming your sign-in…"

async function Callback({
  searchParams,
}: {
  searchParams: Promise<AuthRedirectSearchParams>
}) {
  const destination =
    resolveRedirectUrl(await searchParams, (await headers()).get("host")) ??
    MEMBER_PRODUCTS_PATH
  const query = "?" + new URLSearchParams({ redirect_url: destination })
  const login = "/login" + query
  const register = "/register" + query
  return (
    <>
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
      <AuthCallbackStatus label={pendingLabel} login={login} />
    </>
  )
}

export default function SsoCallbackPage(props: {
  searchParams: Promise<AuthRedirectSearchParams>
}) {
  return (
    <AuthViewShell
      mode="login"
      title="Completing sign-in"
      description="You’ll be redirected when your sign-in is complete."
    >
      <Suspense fallback={<AuthCallbackStatus label={pendingLabel} />}>
        <Callback {...props} />
      </Suspense>
    </AuthViewShell>
  )
}
