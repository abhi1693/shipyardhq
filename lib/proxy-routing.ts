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
  // These public reads never use a session. Embeds must also work on other sites.
  if (
    /^\/api\/embed\/products\/[^/]+\/?$/.test(pathname) ||
    /^\/api\/search\/suggestions\/?$/.test(pathname)
  ) {
    return false
  }

  // This endpoint authenticates its own opaque bearer token. Clerk must not
  // attempt to interpret it as a session JWT.
  if (pathname === "/api/products" || pathname === "/api/products/") {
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
