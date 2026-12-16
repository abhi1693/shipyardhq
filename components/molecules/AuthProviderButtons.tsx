"use client"

import { LoaderCircle } from "lucide-react"
import type { useSocialSignIn } from "@/hooks/useSocialSignIn"
import { Button } from "@/components/atoms/button"
import { AuthProviderSkeleton } from "@/components/molecules/AuthLoadingFields"
import { ProviderLogo } from "@/components/atoms/ProviderLogo"
import { useOAuthProviders } from "@/hooks/useOAuthProviders"

export function AuthProviderButtons({
  disabled,
  social,
}: {
  disabled: boolean
  social: ReturnType<typeof useSocialSignIn>
}) {
  const { loaded, providers } = useOAuthProviders()
  const options = providers.filter((provider) => provider.canSignIn)
  if (loaded && !options.length) return null
  return (
    <div
      className="access-providers"
      aria-busy={!loaded}
      aria-hidden={!loaded || undefined}
    >
      <div className="access-provider-options">
        {!loaded && <AuthProviderSkeleton />}
        {loaded &&
          options.map(({ strategy, label, logo }) => (
            <Button
              variant="ghost"
              size={null}
              key={strategy}
              type="button"
              disabled={disabled}
              onClick={() => void social.start(strategy)}
              pending={social.provider === strategy}
              className="access-provider"
              aria-label={`Continue with ${label}`}
              title={label}
            >
              {social.provider === strategy ? (
                <LoaderCircle
                  className="motion-safe:animate-spin"
                  aria-hidden
                />
              ) : (
                <ProviderLogo label={label} logo={logo} />
              )}
              {options.length === 1
                ? `Continue with ${label}`
                : options.length === 2 || !logo
                  ? label
                  : null}
            </Button>
          ))}
      </div>
      {social.continuation && (
        <p className="access-message" role="status">
          Still here?{" "}
          <a
            className="font-semibold underline"
            href={social.continuation.href}
            referrerPolicy="no-referrer"
          >
            Continue to{" "}
            {options.find(
              ({ strategy }) => strategy === social.continuation?.strategy,
            )?.label ?? "your provider"}
          </a>
        </p>
      )}
      {social.error && (
        <p className="access-message" role="alert">
          {social.error}
        </p>
      )}
      <div className="access-divider">or</div>
    </div>
  )
}
