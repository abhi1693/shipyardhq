export function parseKeywords(text?: string): string[] {
  if (!text) return []
  const set = new Set(
    text
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  )
  return Array.from(set)
}

export function productWebsitePathError(url: URL | null) {
  return url && url.pathname !== "/"
    ? "Use a domain or subdomain without a path, such as https://app.example.com."
    : null
}

export function productWebsiteInputError(raw: string) {
  const url = URL.parse(cleanWebsiteUrlInput(raw))
  const hostname = url?.hostname.replace(/\.$/, "") ?? ""
  if (
    raw.length > 2048 ||
    !url ||
    !/^https?:$/.test(url.protocol) ||
    !hostname.includes(".") ||
    !hostname
      .split(".")
      .every((label) =>
        /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label),
      ) ||
    /[\\@]/.test(raw.split(/[?#]/)[0]) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".localhost")
  )
    return "Enter a public website, such as app.example.com."
  return productWebsitePathError(url)
}

export function cleanWebsiteUrlInput(raw?: string | null): string {
  const value = (raw ?? "").trim()
  if (!value) return ""

  const hasProtocol = /^https?:\/\//i.test(value)
  const isProtocolRelative = /^\/\//.test(value)

  let candidate = value
  if (isProtocolRelative) {
    candidate = `https:${candidate}`
  } else if (!hasProtocol) {
    candidate = candidate.replace(/^\/+/g, "")
    candidate = `https://${candidate}`
  }

  try {
    const url = new URL(candidate)
    if (url.username || url.password || value.includes("\\")) return value
    const isRootPath = !url.pathname || url.pathname === "/"
    const hasQueryOrHash = Boolean(url.search || url.hash)
    if (isRootPath && !hasQueryOrHash) {
      return url.origin
    }
    return `${url.origin}${url.pathname}${url.search}${url.hash}`
  } catch {
    return candidate.replace(/\/+$/g, "")
  }
}

export function coercePricing<
  T extends {
    pricingModel: string
    startingPriceCents?: number | null
    currencyCode?: string | null
  },
>(values: T) {
  if (
    values.pricingModel === "free" ||
    values.pricingModel === "custom" ||
    values.startingPriceCents == null
  ) {
    return { ...values, startingPriceCents: null, currencyCode: null }
  }
  return values
}

export function normalizeLinkInput(raw: string) {
  const trimmed = raw.trim()
  if (!trimmed) return ""
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed
  if (trimmed.includes(".") || trimmed.includes("/")) {
    return `https://${trimmed.replace(/^\/+/, "")}`
  }
  return trimmed
}

export function normalizeXUrl(raw: string) {
  const trimmed = raw.trim()
  if (!trimmed) return ""
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed

  const handle = trimmed.replace(/^@/, "")
  if (/^[A-Za-z0-9_]{1,30}$/.test(handle)) {
    return `https://x.com/${handle}`
  }

  return normalizeLinkInput(trimmed)
}
