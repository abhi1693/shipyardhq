import type { SetActiveNavigate } from "@clerk/nextjs/types"

export function authNavigation(destination: string): SetActiveNavigate {
  return ({ session, decorateUrl }) => {
    const url = session.currentTask
      ? "/login/tasks?" + new URLSearchParams({ redirect_url: destination })
      : destination
    window.location.assign(decorateUrl(url))
  }
}

export function ssoCallbackUrl(destination: string) {
  return "/sso-callback?" + new URLSearchParams({ redirect_url: destination })
}
