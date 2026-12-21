"use client"

import { HandleSSOCallback } from "@clerk/nextjs"
import { useRouter } from "next/navigation"

import Providers from "@/components/layout/providers"
import { sanitizeRedirectUrl } from "@/lib/auth/redirect"
import { MEMBER_BASE_PATH } from "@/lib/routes"

function returnPath() {
  const destination = new URLSearchParams(window.location.search).get(
    "redirect_url",
  )
  return (
    sanitizeRedirectUrl(destination ?? undefined, window.location.host) ??
    MEMBER_BASE_PATH
  )
}

export default function SsoCallbackPage() {
  const router = useRouter()

  function resume(path: "/login" | "/register") {
    router.replace(`${path}?redirect_url=${encodeURIComponent(returnPath())}`)
  }

  return (
    <Providers>
      <main className="flex min-h-screen items-center justify-center bg-[#f8f9ff] px-6 text-center text-sm text-[#43474c]">
        {/* HandleSSOCallback renders the legacy clerk-captcha element itself. */}
        <HandleSSOCallback
          navigateToApp={({ decorateUrl }) => {
            const destination = decorateUrl(returnPath())
            if (destination.startsWith("http")) {
              window.location.replace(destination)
            } else {
              router.replace(destination)
            }
          }}
          navigateToSignIn={() => resume("/login")}
          navigateToSignUp={() => resume("/register")}
        />
      </main>
    </Providers>
  )
}
