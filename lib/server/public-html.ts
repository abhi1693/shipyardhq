import "server-only"

import { lookup } from "node:dns"
import { Agent, fetch as fetchPublic } from "undici"
import { isIP } from "node:net"

const MAX_BYTES = 2_000_000
const TIMEOUT_MS = 12_000
const MAX_REDIRECTS = 5

function isPrivateIpv4(address: string) {
  const parts = address.split(".").map(Number)
  if (
    parts.length !== 4 ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  )
    return true
  const [a, b] = parts
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  )
}

function isPrivateIpv6(address: string) {
  const normalized = address.toLowerCase().split("%")[0]
  return (
    !/^[23]/.test(normalized) ||
    /^(?:2002:|2001:0*:|2001:db8:)/.test(normalized)
  )
}

export function isPrivateAddress(address: string) {
  const version = isIP(address)
  return version === 4
    ? isPrivateIpv4(address)
    : version === 6
      ? isPrivateIpv6(address)
      : true
}

export function normalizePublicUrl(raw: string) {
  const withProtocol = /^[a-z][a-z\d+.-]*:/i.test(raw.trim())
    ? raw.trim()
    : `https://${raw.trim()}`
  const url = new URL(withProtocol)
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error("Enter a public HTTP or HTTPS URL.")
  if (
    !url.hostname ||
    url.hostname === "localhost" ||
    url.hostname.endsWith(".localhost") ||
    url.hostname.endsWith(".local")
  )
    throw new Error("Private and local network URLs are not supported.")
  const hostname = url.hostname.replace(/^\[|\]$/g, "")
  if (isIP(hostname) && isPrivateAddress(hostname))
    throw new Error("Private and local network URLs are not supported.")
  return url
}

// Check the address used by the socket, including each redirect hop.
const publicAgent = new Agent({
  connect: {
    lookup(host, options, callback) {
      lookup(host, { ...options, all: true }, (error, addresses) => {
        if (
          error ||
          !addresses.length ||
          addresses.some(({ address }) => isPrivateAddress(address))
        ) {
          callback(
            error ??
              new Error("The hostname does not resolve to a public address."),
            "",
            0,
          )
          return
        }
        if (options.all) callback(null, addresses)
        else callback(null, addresses[0].address, addresses[0].family)
      })
    },
  },
})

async function readLimited(response: Awaited<ReturnType<typeof fetchPublic>>) {
  const length = Number(response.headers.get("content-length"))
  if (Number.isFinite(length) && length > MAX_BYTES) {
    await response.body?.cancel()
    throw new Error("The response is larger than the 2 MB audit limit.")
  }
  if (!response.body) return ""
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BYTES) {
      await reader.cancel()
      throw new Error("The response is larger than the 2 MB audit limit.")
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return new TextDecoder().decode(bytes)
}

export class PublicHttpError extends Error {
  constructor(status: number) {
    super(
      status === 404
        ? "Page not found (HTTP 404)."
        : `The page returned HTTP ${status}.`,
    )
  }
}

export type PublicFetchResult = {
  requestedUrl: string
  finalUrl: string
  status: number
  responseTimeMs: number
  contentType: string
  body: string
  sizeBytes: number
}

export async function fetchPublicResource(
  rawUrl: string,
  accept = "text/html,application/xhtml+xml",
  allowedTypes?: readonly string[],
  signal?: AbortSignal,
): Promise<PublicFetchResult> {
  const requested = normalizePublicUrl(rawUrl)
  let current = requested
  const started = performance.now()
  for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect += 1) {
    const response = await fetchPublic(current, {
      dispatcher: publicAgent,
      redirect: "manual",
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)])
        : AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        Accept: accept,
        "User-Agent":
          "ShipyardHQ-SEO-Audit/1.0 (+https://shipyardhq.dev/tools)",
      },
      cache: "no-store",
    })
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel()
      const location = response.headers.get("location")
      if (!location)
        throw new Error("The server returned a redirect without a destination.")
      current = normalizePublicUrl(new URL(location, current).href)
      continue
    }
    if (!response.ok) {
      await response.body?.cancel()
      throw new PublicHttpError(response.status)
    }
    if (
      allowedTypes &&
      !allowedTypes.includes(
        (response.headers.get("content-type") ?? "")
          .split(";")[0]
          .trim()
          .toLowerCase(),
      )
    ) {
      await response.body?.cancel()
      throw new Error("The URL did not return the expected text document.")
    }
    const body = await readLimited(response)
    return {
      requestedUrl: requested.toString(),
      finalUrl: current.toString(),
      status: response.status,
      responseTimeMs: Math.round(performance.now() - started),
      contentType: response.headers.get("content-type") ?? "",
      body,
      sizeBytes: new TextEncoder().encode(body).byteLength,
    }
  }
  throw new Error("The page exceeded the redirect limit.")
}

export async function fetchPublicHtml(rawUrl: string) {
  const types = ["text/html", "application/xhtml+xml"]
  return fetchPublicResource(rawUrl, types.join(","), types)
}
