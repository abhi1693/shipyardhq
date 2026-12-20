const staticRoutes = new Set([
  "/",
  "/_next/image",
  "/about",
  "/alternatives",
  "/analytics",
  "/auth/suspended",
  "/browse",
  "/categories",
  "/editorial-policy",
  "/favicon.ico",
  "/guides",
  "/leaderboard",
  "/legal/privacy-policy",
  "/legal/terms",
  "/llms.txt",
  "/login",
  "/md",
  "/member",
  "/member/account/profile",
  "/member/products",
  "/metrics",
  "/platforms",
  "/pricing",
  "/advertise",
  "/member/purchases",
  "/member/campaigns",
  "/member/admin/commerce",
  "/api/advertising/cart",
  "/api/advertising/placements",
  "/product-types",
  "/register",
  "/robots.txt",
  "/sitemap.xml",
  "/sso-callback",
  "/tags",
  "/tools",
  "/use-cases",
  "/users",
  "/why-shipyard",
])

export function normalizeMetricRoute(url: string | undefined) {
  if (!url) return "unknown"

  let pathname = "unknown"
  try {
    pathname = new URL(url, "https://shipyard.local").pathname
  } catch {
    return "unknown"
  }

  if (staticRoutes.has(pathname)) return pathname
  if (pathname.startsWith("/_next/static/")) return "/_next/static/:path"
  if (
    /^\/(assets|images|illustrations|affiliates|providers)\//.test(pathname)
  ) {
    return "/assets/:path"
  }
  if (pathname.startsWith("/tools/")) return "/tools/:slug"
  if (pathname.startsWith("/editor-picks/")) return "/editor-picks/:category"
  if (pathname.startsWith("/verified/")) return "/verified/:category"
  if (pathname.startsWith("/trends/categories/"))
    return "/trends/categories/:slug"
  if (pathname.startsWith("/login/")) return "/login/:path"
  if (pathname.startsWith("/register/")) return "/register/:path"
  if (pathname.startsWith("/md/")) {
    return "/md/:path"
  }
  if (pathname.startsWith("/api/embed/products/")) {
    return "/api/embed/products/:slug"
  }
  if (pathname.startsWith("/api/products/") && pathname.endsWith("/upvote")) {
    return "/api/products/:slug/upvote"
  }
  if (pathname.startsWith("/api/products/") && pathname.includes("/media/")) {
    return "/api/products/:slug/media/:id"
  }
  if (pathname.startsWith("/api/products/") && pathname.endsWith("/media")) {
    return "/api/products/:slug/media"
  }
  if (pathname.startsWith("/api/")) return "/api/:path"
  if (pathname.startsWith("/member/products/add/")) {
    return "/member/products/add/:draftId/:step"
  }
  if (pathname.startsWith("/member/products/") && pathname.includes("/edit/")) {
    return "/member/products/:slug/edit/:step"
  }
  if (
    pathname.startsWith("/member/products/") &&
    pathname.endsWith("/analytics")
  ) {
    return "/member/products/:slug/analytics"
  }
  if (pathname.startsWith("/member/products/")) return "/member/products/:slug"
  if (pathname.startsWith("/member/")) return "/member/:path"
  if (pathname.startsWith("/products/")) return "/products/:slug"
  if (pathname.startsWith("/categories/")) return "/categories/:slug"
  if (pathname.startsWith("/alternatives/")) return "/alternatives/:slug"
  if (pathname.startsWith("/users/")) return "/users/:id"
  if (pathname.startsWith("/tags/")) return "/tags/:slug"
  if (pathname.startsWith("/platforms/")) return "/platforms/:platform"
  if (pathname.startsWith("/product-types/")) {
    return "/product-types/:productType"
  }
  if (pathname.startsWith("/pricing/")) return "/pricing/:pricingModel"
  if (pathname.startsWith("/use-cases/")) return "/use-cases/:slug"
  if (pathname.startsWith("/guides/")) return "/guides/:slug"
  if (pathname.startsWith("/leaderboard/daily/")) {
    return "/leaderboard/daily/:year/:month/:day"
  }
  if (pathname.startsWith("/leaderboard/weekly/")) {
    return "/leaderboard/weekly/:year/:week"
  }
  if (pathname.startsWith("/leaderboard/monthly/")) {
    return "/leaderboard/monthly/:year/:month"
  }
  if (pathname.startsWith("/leaderboard/")) return "/leaderboard/:path"
  if (pathname.startsWith("/sitemap-")) return "/sitemap/:path"
  if (pathname.startsWith("/r/")) return "/r/:slug"

  return "unmatched"
}
