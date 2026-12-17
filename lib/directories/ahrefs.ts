import { setTimeout as wait } from "node:timers/promises"
import { z } from "zod"

export const ratingVersion = "dr3"
const ratingResponse = z.object({
  domain_rating: z.object({ domain_rating: z.number().min(0).max(100) }),
})

export class RatingLookupError extends Error {
  constructor(
    message: string,
    readonly stopBatch = false,
  ) {
    super(message)
  }
}

function retryDelay(header: string | null, attempt: number) {
  const fallback = 1000 * 2 ** attempt
  if (!header) return fallback
  const delay = /^\d+$/.test(header)
    ? Number(header) * 1000
    : Date.parse(header) - Date.now()
  return Number.isFinite(delay) ? Math.max(fallback, delay) : fallback
}

// Only the operator command calls Ahrefs. Never forward authorization on redirects
// or include the upstream body, headers or API key in diagnostics.
export async function lookupDomainRating(domain: string, key: string) {
  const url = new URL("https://api.ahrefs.com/v3/public/domain-rating-free")
  url.search = new URLSearchParams({
    target: domain,
    version: ratingVersion,
    output: "json",
  }).toString()
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      headers: { Authorization: "Bearer " + key, Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    }).catch(() => null)

    if (response?.ok) {
      const result = ratingResponse.safeParse(
        await response.json().catch(() => null),
      )
      if (!result.success)
        throw new RatingLookupError("Unexpected rating response")
      return result.data.domain_rating.domain_rating
    }
    const status = response?.status
    const delay = retryDelay(
      response?.headers.get("retry-after") ?? null,
      attempt,
    )
    await response?.body?.cancel()
    if (
      attempt >= 2 ||
      delay > 30000 ||
      (status !== undefined && status !== 429 && status < 500)
    ) {
      throw new RatingLookupError(
        status ? "Ahrefs HTTP " + status : "Ahrefs request failed",
        status === 401 || status === 403 || status === 429 || delay > 30000,
      )
    }
    await wait(delay)
  }
}
