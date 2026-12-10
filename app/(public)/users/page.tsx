import { notFound } from "next/navigation"
import {
  getPublicUsersPage,
  MAKERS_DIRECTORY_PAGE_SIZE,
} from "@/actions/public/users/actions"
import {
  directoryPageNumber,
  directoryPath,
  type DirectoryPageSearch,
} from "@/lib/directory-url"
import { Suspense } from "react"

import { UsersIndexPageContent } from "@/components/templates/public/users/index/page-content"
import { UsersIndexSkeleton } from "@/components/templates/public/users/index/skeleton"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import type { Metadata } from "next"
import { buildPageMetadata } from "@/lib/metadata"
import { HOME_PATH, USERS_PATH } from "@/lib/routes"

const PAGE_TITLE = "Makers — Shipyard"

type Props = { searchParams: DirectoryPageSearch }

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const page = directoryPageNumber((await searchParams).page)
  if (
    page > 1 &&
    !(await getPublicUsersPage({ page, pageSize: MAKERS_DIRECTORY_PAGE_SIZE }))
      .items.length
  )
    notFound()
  const path = directoryPath(USERS_PATH, { page })
  return buildPageMetadata({
    title: PAGE_TITLE,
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
  })
}

export default function UsersIndexPage(props: Props) {
  return (
    <Suspense fallback={<UsersIndexSkeleton />}>
      <MakersPage {...props} />
    </Suspense>
  )
}

async function MakersPage({ searchParams }: Props) {
  const path = directoryPath(USERS_PATH, {
    page: directoryPageNumber((await searchParams).page),
  })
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
