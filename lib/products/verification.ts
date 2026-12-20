import { createHash } from "crypto"
import { cleanWebsiteUrlInput } from "@/lib/productWizard/transform"

/**
 * Deterministically derive the TXT payload we ask owners to publish for DNS verification.
 * Uses a truncated sha256 hash of the normalized website URL to keep the token stable.
 */
export function generateVerificationTxtFromWebsite(websiteUrl: string): string {
  const normalized = websiteUrl.trim().toLowerCase()
  const hash = createHash("sha256")
    .update(normalized)
    .digest("hex")
    .slice(0, 12)
  return `prod-verif-shipyard-${hash}`
}

// Drafts store URL.href (usually with a trailing slash), while listings store
// the cleaned website. Honor an older draft's record only if it belongs to
// the same website. Never use arbitrary form input as proof of ownership.
export function draftVerificationTxt(websiteUrl: string, previous?: string) {
  const website = cleanWebsiteUrlInput(websiteUrl)
  if (!website) return ""
  if (
    previous &&
    URL.parse(website)?.origin === website &&
    previous === generateVerificationTxtFromWebsite(website + "/")
  )
    return previous
  return generateVerificationTxtFromWebsite(website)
}
