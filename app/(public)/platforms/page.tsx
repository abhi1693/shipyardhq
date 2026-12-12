import { IconBrandChrome } from "@tabler/icons-react"
import {
  Globe2,
  Laptop,
  Monitor,
  Smartphone,
  TabletSmartphone,
} from "lucide-react"
import type { ReactNode } from "react"

import { TaxonomyIndexPage } from "@/components/templates/public/common/TaxonomyIndexPage"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import {
  getPlatformMeta,
  PLATFORM_SLUGS,
  type PlatformSlug,
} from "@/lib/platforms/config"
import { getProductSliceTotal } from "@/lib/pseo/product-slices"
import { HOME_PATH, PLATFORMS_PATH } from "@/lib/routes"
import { buildPageMetadata } from "@/lib/metadata"
import { BRAND_NAME } from "@/lib/brand"

const PAGE_TITLE = "Platforms"

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: `Browse ${BRAND_NAME} product launches by platform, from web apps and mobile apps to desktop software, browser extensions, and APIs.`,
  canonical: PLATFORMS_PATH,
})

const platformIcons: Record<PlatformSlug, ReactNode> = {
  web: <Globe2 className="h-5 w-5" aria-hidden />,
  ios: <Smartphone className="h-5 w-5" aria-hidden />,
  android: <TabletSmartphone className="h-5 w-5" aria-hidden />,
  mac: <Laptop className="h-5 w-5" aria-hidden />,
  windows: <Monitor className="h-5 w-5" aria-hidden />,
  linux: <Monitor className="h-5 w-5" aria-hidden />,
  chrome: <IconBrandChrome className="h-5 w-5" aria-hidden />,
}

export default async function PlatformsPage() {
  const items = await Promise.all(
    PLATFORM_SLUGS.map(async (slug) => {
      const meta = getPlatformMeta(slug)

      if (!meta) {
        throw new Error(`Missing platform metadata for ${slug}`)
      }

      return {
        slug: meta.slug,
        name: meta.label,
        description: meta.description,
        count: await getProductSliceTotal({ platform: meta.value }),
        icon: platformIcons[slug],
      }
    }),
  )

  return (
    <TaxonomyIndexPage
      carbonPathname="/platforms"
      kind="platforms"
      description="Find products for your devices and operating systems."
      items={items}
      structuredData={
        <CoreStructuredData
          scriptKeyPrefix="platforms"
          webPage={{ path: PLATFORMS_PATH, name: PAGE_TITLE }}
          breadcrumbs={{
            items: [
              { name: "Home", path: HOME_PATH },
              { name: PAGE_TITLE, path: PLATFORMS_PATH },
            ],
          }}
        />
      }
    />
  )
}
