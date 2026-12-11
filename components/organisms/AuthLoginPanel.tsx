"use client"

import { ClerkFailed, ClerkLoading, SignIn } from "@clerk/nextjs"
import Link from "next/link"
import AuthViewShell from "@/components/layout/AuthViewShell"
import { LEGAL_PRIVACY_PATH, MEMBER_BASE_PATH } from "@/lib/routes"
import { siteConfig } from "@/lib/siteConfig"

export default function AuthLoginPanel({
  redirectUrl,
}: {
  redirectUrl?: string
}) {
  return (
    <AuthViewShell>
      <div className="access-heading">
        <h1>Sign in to Shipyard</h1>
      </div>
      <div className="access-sign-in-options">
        <ClerkLoading>
          <p className="access-notice" role="status">
            Loading sign-in options…
          </p>
        </ClerkLoading>
        <ClerkFailed>
          <p className="access-notice" role="alert">
            Sign-in options couldn’t load. Refresh the page to try again.
          </p>
        </ClerkFailed>
        <SignIn
          routing="path"
          path="/login"
          signUpUrl="/register"
          forceRedirectUrl={redirectUrl ?? MEMBER_BASE_PATH}
          appearance={{
            variables: {
              colorPrimary: "#285e4e",
              colorForeground: "#192f36",
              colorMutedForeground: "#475f65",
              fontFamily: "inherit",
            },
            elements: {
              rootBox: "access-clerk",
              cardBox: "access-clerk-card",
              card: "access-clerk-inner",
              headerTitle: "access-clerk-title",
              socialButtonsBlockButtonText: "access-provider-label",
              formFieldInput: "access-clerk-field",
              formButtonPrimary: "access-clerk-submit",
              footerActionLink: "access-clerk-link",
              footer: "access-clerk-footer",
            },
          }}
        />
      </div>
      <div className="access-links">
        <Link href={LEGAL_PRIVACY_PATH}>Privacy policy</Link>
        <a href={`mailto:${siteConfig.adminEmail}`}>Contact support</a>
      </div>
    </AuthViewShell>
  )
}
