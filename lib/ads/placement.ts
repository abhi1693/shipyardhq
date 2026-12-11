import { toolPath } from "@/lib/routes"
import { FREE_TOOL_SLUGS } from "@/lib/tools/types"

const toolPaths = new Set(FREE_TOOL_SLUGS.map(toolPath))

export function isCarbonTaxonomyPath(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/"
  return (
    /^\/(?:categories|alternatives|tags|platforms|product-types)(?:\/[^/]+)?$/.test(
      path,
    ) ||
    /^\/pricing\/[^/]+$/.test(path) ||
    /^\/categories\/[^/]+\/(?:pricing|platforms|product-types)\/[^/]+$/.test(
      path,
    ) ||
    /^\/alternatives\/[^/]+\/categories\/[^/]+$/.test(path) ||
    /^\/(?:verified|editor-picks)\/[^/]+$/.test(path) ||
    /^\/trends\/categories\/[^/]+$/.test(path)
  )
}

export function isCarbonDiscoveryPath(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/"
  return (
    path === "/" ||
    path === "/browse" ||
    toolPaths.has(path) ||
    /^\/guides\/[a-z0-9-]+$/.test(path) ||
    /^\/users(?:\/[^/]+)?$/.test(path) ||
    isCarbonTaxonomyPath(path) ||
    /^\/products\/[^/]+$/.test(path) ||
    path === "/leaderboard" ||
    /^\/leaderboard\/(?:weekly|monthly)$/.test(path) ||
    /^\/leaderboard\/daily\/\d{4}\/\d{1,2}\/\d{1,2}$/.test(path) ||
    /^\/leaderboard\/(?:weekly|monthly)\/\d{4}\/\d{1,2}$/.test(path)
  )
}

export function isCarbonAdPath(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/"
  return (
    isCarbonDiscoveryPath(path) ||
    path === "/member/overview" ||
    /^\/member\/products\/(?!add$)[^/]+$/.test(path)
  )
}
