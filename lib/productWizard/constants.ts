export const MAX_LISTING_CHOICES = 3
export const MAX_DESCRIPTION_LENGTH = 4800

export const PRODUCT_TYPES = [
  "saas",
  "browser_extension",
  "mobile_app",
  "desktop_app",
  "api",
  "open_source",
  "other",
] as const

export const PRICING_MODELS = [
  "free",
  "freemium",
  "subscription",
  "one_time",
  "custom",
] as const

export const PLATFORMS = [
  "web",
  "ios",
  "android",
  "mac",
  "windows",
  "linux",
  "chrome_extension",
  "firefox_extension",
] as const

export const NAME_MAX_CHARS = 60
export const TAGLINE_MAX_CHARS = 90
export const MAX_KEYWORDS = 10
export const MAX_KEYWORD_LENGTH = 32

const platformRestrictions: Partial<
  Record<(typeof PRODUCT_TYPES)[number], readonly string[]>
> = {
  browser_extension: ["chrome_extension", "firefox_extension"],
  mobile_app: ["ios", "android"],
  desktop_app: ["mac", "windows", "linux"],
  api: ["web"],
}

export function platformsForType(type: string): readonly string[] | undefined {
  return platformRestrictions[type as (typeof PRODUCT_TYPES)[number]]
}
