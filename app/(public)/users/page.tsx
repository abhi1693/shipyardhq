import { robotsForInventoryCount } from "@/lib/seo/indexing"
import { notFound } from "next/navigation"
import {
  getPublicUsersPage,
  MAKERS_DIRECTORY_PAGE_SIZE,
} from "@/actions/public/users/actions"
import { directoryPath } from "@/lib/directory-url"
import {
  makerDirectoryParams,
  type MakerDirectorySearch,
} from "@/lib/users/directory"
import { Suspense } from "react"

import { UsersIndexPageContent } from "@/components/templates/public/users/index/page-content"
import { MakersSkeleton } from "@/components/templates/public/users/MakersSkeleton"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import type { Metadata } from "next"
import { buildPageMetadata } from "@/lib/metadata"
import { HOME_PATH, USERS_PATH } from "@/lib/routes"

const PAGE_TITLE = "Makers — Shipyard"

type Props = { searchParams: MakerDirectorySearch }

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { page, query, category } = makerDirectoryParams(await searchParams)
  const result =
    query || category || page > 1
      ? await getPublicUsersPage({
          page,
          query,
          category,
          pageSize: MAKERS_DIRECTORY_PAGE_SIZE,
        })
      : null
  if (page > 1 && !result?.items.length) notFound()
  const path = directoryPath(USERS_PATH, { page, query, category })
  return {
    ...buildPageMetadata({
      title: query ? `Makers matching “${query}” — Shipyard` : PAGE_TITLE,
      description:
        "Explore Shipyard makers, see what they have launched, and discover who is building momentum right now.",
      canonical: path,
      openGraph: {
        url: path,
        type: "website",
      },
      twitter: {
        card: "summary",
      },
    }),
    ...(result && { robots: robotsForInventoryCount(result.total) }),
  }
}

export default function UsersIndexPage(props: Props) {
  return (
    <Suspense fallback={<MakersSkeleton />}>
      <MakersPage {...props} />
    </Suspense>
  )
}

async function MakersPage({ searchParams }: Props) {
  const path = directoryPath(
    USERS_PATH,
    makerDirectoryParams(await searchParams),
  )
  return (
    <>
      <CoreStructuredData
        scriptKeyPrefix="users"
        webPage={{ path, name: PAGE_TITLE }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: PAGE_TITLE, path },
          ],
        }}
      />
      <UsersIndexPageContent searchParams={searchParams} />
    </>
  )
}
