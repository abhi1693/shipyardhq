import { JsonLdScript } from "next-seo"

import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { ToolsIndexPage } from "@/components/templates/public/tools"
import { buildPageMetadata } from "@/lib/metadata"
import { HOME_PATH, TOOLS_PATH, toolPath } from "@/lib/routes"
import { resolveSiteUrl } from "@/lib/siteConfig"
import {
  FREE_SEO_TOOLS,
  FREE_TOOLS_PAGE_DESCRIPTION,
  FREE_TOOLS_PAGE_TITLE,
} from "@/lib/tools/catalog"
import { groupTools } from "@/lib/tools/groups"

const PAGE_TITLE = FREE_TOOLS_PAGE_TITLE
const PAGE_DESCRIPTION = FREE_TOOLS_PAGE_DESCRIPTION

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  canonical: TOOLS_PATH,
})

export default function FreeToolsPage() {
  const siteUrl = resolveSiteUrl()
  const orderedTools = groupTools(FREE_SEO_TOOLS).flatMap(
    (group) => group.tools,
  )
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${siteUrl}${TOOLS_PATH}#itemlist`,
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    numberOfItems: orderedTools.length,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    itemListElement: orderedTools.map((tool, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: tool.name,
      url: `${siteUrl}${toolPath(tool.slug)}`,
    })),
  }

  return (
    <ToolsIndexPage
      structuredData={
        <>
          <CoreStructuredData
            scriptKeyPrefix="free-seo-tools"
            webPage={{
              path: TOOLS_PATH,
              name: PAGE_TITLE,
              description: PAGE_DESCRIPTION,
              keywords: [
                "free SEO tools",
                "SEO audit tools",
                "technical SEO tools",
                "content analysis tools",
                "schema generators",
              ],
              mainEntity: {
                type: "ItemList",
                id: `${siteUrl}${TOOLS_PATH}#itemlist`,
              },
            }}
            breadcrumbs={{
              items: [
                { name: "Home", path: HOME_PATH },
                { name: "Free SEO Tools", path: TOOLS_PATH },
              ],
            }}
          />
          <JsonLdScript
            data={itemList}
            scriptKey="free-seo-tools-itemlist-jsonld"
          />
        </>
      }
    />
  )
}
