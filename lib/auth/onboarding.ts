import { sanitizeRedirectUrl } from "@/lib/auth/redirect"
import {
  BROWSE_PATH,
  MEMBER_BASE_PATH,
  MEMBER_ONBOARDING_PATH,
  MEMBER_PRODUCTS_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
} from "@/lib/routes"

export function onboardingDestination(
  target?: string,
  intent?: "launch-product" | "explore",
  fromNavbar = false,
) {
  const local = target?.startsWith("/") && sanitizeRedirectUrl(target, null)
  if (local) {
    const { pathname, search, hash } = new URL(local, "https://local.invalid")
    const memberPage =
      pathname.startsWith(MEMBER_BASE_PATH + "/") &&
      !pathname.startsWith(MEMBER_ONBOARDING_PATH) &&
      pathname !== "/member/overview" &&
      local !== MEMBER_PRODUCTS_PATH
    if (
      memberPage ||
      local === "/advertise?cart=open" ||
      (fromNavbar &&
        intent === "explore" &&
        !pathname.startsWith(MEMBER_BASE_PATH))
    ) {
      // Revalidate the normalized path, including encoded dot segments.
      const path = sanitizeRedirectUrl(pathname + search + hash, null)
      if (path) return path
    }
  }
  if (intent === "launch-product") return MEMBER_PRODUCTS_ADD_PATH
  if (intent === "explore") return BROWSE_PATH
  return MEMBER_PRODUCTS_PATH
}
