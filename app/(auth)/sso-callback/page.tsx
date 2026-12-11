import { AuthenticateWithRedirectCallback, ClerkFailed } from "@clerk/nextjs"
import Link from "next/link"
import Providers from "@/components/layout/providers"

export default function SsoCallbackPage() {
  return (
    <Providers>
      <main className="access-status">
        <article>
          <h1>Completing sign-in</h1>
          <p role="status">
            You’ll be redirected when your sign-in is complete.
          </p>
          <div id="clerk-captcha" />
          <AuthenticateWithRedirectCallback />
          <ClerkFailed>
            <p role="alert">The sign-in service couldn’t load.</p>
          </ClerkFailed>
          <div className="access-status-actions">
            <Link href="/login" className="access-status-link">
              Return to sign in
            </Link>
          </div>
        </article>
      </main>
    </Providers>
  )
}
