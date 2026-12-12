import { useId, type ReactNode } from "react"

import { BrandWordmark } from "@/components/molecules/BrandWordmark"

type Props = {
  mode: "login" | "register" | "onboarding"
  redirectUrl?: string
  title?: string
  description?: string
  verificationEmail?: string
  children: ReactNode
}

export default function AuthViewShell({
  mode,
  redirectUrl,
  verificationEmail,
  title,
  description,
  children,
}: Props) {
  const headingId = useId()
  const isLogin = mode === "login"
  const otherPage = isLogin ? "/register" : "/login"
  const switchHref = redirectUrl
    ? otherPage + "?" + new URLSearchParams({ redirect_url: redirectUrl })
    : otherPage

  return (
    <main className="access-page" data-mode={mode}>
      <div className="access-workspace">
        <div className="access-brand">
          <BrandWordmark
            prefetch={false}
            compact
            eager
            aria-label="Shipyard HQ home"
          />
        </div>
        <section className="access-panel" aria-labelledby={headingId}>
          <header className="access-heading">
            <h1 id={headingId}>
              {title ??
                (verificationEmail
                  ? "Verify your email"
                  : isLogin
                    ? "Sign in to Shipyard"
                    : "Create your account")}
            </h1>
            {description ? (
              <p>{description}</p>
            ) : verificationEmail ? (
              <p role="status">Enter the code sent to {verificationEmail}.</p>
            ) : mode === "onboarding" ? null : (
              <p>
                {isLogin ? "New to Shipyard?" : "Already have an account?"}{" "}
                {/* Start a new document so an in-flight OAuth request cannot outlive its form. */}
                <a href={switchHref}>
                  {isLogin ? "Create an account" : "Sign in"}
                </a>
              </p>
            )}
          </header>
          {children}
        </section>
      </div>
      <div className="access-art" aria-hidden="true" />
    </main>
  )
}
