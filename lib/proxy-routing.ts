import { MEMBER_BASE_PATH } from "@/lib/routes"

const CLERK_HANDLED_PATH_PREFIXES = [
  "/api",
  "/auth",
  "/login",
  "/register",
  "/sso-callback",
  "/verify-link",
  "/trpc",
] as const

// These routes are either public reads or authenticate their own bearer token
// or webhook signature. A session handshake can rewrite the request before
// the handler sees it. Keep exact paths so nested member actions still use Clerk.
const SESSION_INDEPENDENT_API_PATHS = new Set([
  "/api/products/refresh",
  "/api/advertising/placements",
  "/api/homepage/feed",
  "/api/homepage/refresh",
  "/api/search/suggestions",
  "/api/discovery/search",
  "/api/webhooks/dodo",
])

export function isDocumentRequest(request: Request) {
  return (
    (request.method === "GET" || request.method === "HEAD") &&
    request.headers.get("rsc") !== "1" &&
    request.headers.get("accept")?.split(";")[0].trim().toLowerCase() !==
      "text/x-component"
  )
}

function matchesPathPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

export function isMemberPath(pathname: string) {
  return matchesPathPrefix(pathname, MEMBER_BASE_PATH)
}

export function shouldRunClerkMiddleware(pathname: string) {
  const path = pathname.replace(/\/$/, "")
  if (
    SESSION_INDEPENDENT_API_PATHS.has(path) ||
    /^\/api\/embed\/products\/[^/]+$/.test(path)
  ) {
    return false
  }

  return (
    isMemberPath(pathname) ||
    CLERK_HANDLED_PATH_PREFIXES.some((prefix) =>
      matchesPathPrefix(pathname, prefix),
    )
  )
}

export function resolveSitemapChunkRewritePath(pathname: string) {
  const shard = pathname.match(
    /^\/(sitemap-(?:products|alternatives|makers|directories))[-/](\d+)\.xml$/,
  )
  return shard ? `/${shard[1]}/${shard[2]}` : null
}
