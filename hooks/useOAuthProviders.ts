"use client"

import { useClerk } from "@clerk/nextjs"
import type { UserSettingsResource } from "@clerk/nextjs/types"

export function useClerkSettings() {
  const clerk = useClerk() as ReturnType<typeof useClerk> & {
    __internal_environment?: { userSettings?: UserSettingsResource }
  }
  return {
    loaded: clerk.loaded,
    failed: clerk.status === "error",
    settings: clerk.loaded
      ? clerk.__internal_environment?.userSettings
      : undefined,
  }
}

export function providerLabel(provider: string) {
  return provider
    .replace(/^oauth_/, "")
    .replace(/^custom_/, "")
    .split(/[_-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

export function useOAuthProviders() {
  const { loaded, failed, settings } = useClerkSettings()
  const strategies = settings?.socialProviderStrategies ?? []
  const providers = strategies.flatMap((strategy) => {
    const entry = settings?.social?.[strategy]
    if (entry?.enabled === false) return []
    return [
      {
        strategy,
        label: entry?.name?.trim() || providerLabel(strategy),
        logo: entry?.logo_url || undefined,
        canSignIn:
          settings?.authenticatableSocialStrategies?.includes(strategy) ??
          entry?.authenticatable !== false,
      },
    ]
  })
  return { loaded, failed, providers }
}
