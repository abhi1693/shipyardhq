import { notFound } from "next/navigation"
import { directoryPageNumber, directoryPath } from "@/lib/directory-url"
import type { Metadata } from "next"
import { Suspense } from "react"
import { JsonLdScript } from "next-seo"

import { UserProfilePageContent } from "@/components/templates/public/users/detail/page-content"
import { UserProfileSkeleton } from "@/components/templates/public/users/detail/skeleton"
import { getPublicUsersWithCounts } from "@/actions/public/users/actions"
import { getUserProfilePayload } from "@/lib/users/page-cache"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { buildProfilePageJsonLd } from "@/lib/seo/profile-page"
import { buildMetaDescription, buildPageMetadata } from "@/lib/metadata"
import { HOME_PATH, USERS_PATH, userPath } from "@/lib/routes"
import { robotsForInventoryCount } from "@/lib/seo/indexing"

export async function generateStaticParams() {
  const users = await getPublicUsersWithCounts()

  return users.map((user) => ({
    id: user.id,
  }))
}

export async function generateMetadata(
  props: Parameters<typeof UserProfilePageContent>[0],
): Promise<Metadata> {
  const { id } = await props.params
  const page = directoryPageNumber((await props.searchParams).page)
  const payload = await getUserProfilePayload(id, page)
  if (!payload || (page > 1 && !payload.productsPage.items.length)) notFound()
  const { profile: user, totalProducts } = payload

  const fullName =
    `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "Shipyard maker"
  const relativeUrl = directoryPath(userPath(id), { page })
  const productLabel =
    totalProducts === 1
      ? "1 published product"
      : `${totalProducts.toLocaleString("en-US")} published products`
  const fallbackDescription = `${fullName}'s Shipyard maker profile features ${productLabel}. View launches, verified products, and founder activity.`
  const description =
    buildMetaDescription(
      `${fullName} is a Shipyard maker with ${productLabel}. Explore their product launches, founder profile, and discovery activity.`,
      fallbackDescription,
    ) ?? fallbackDescription

  return {
    ...buildPageMetadata({
      title: fullName,
      section: "Profile",
      description,
      canonical: relativeUrl,
      openGraph: {
        url: relativeUrl,
        type: "profile",
        description,
      },
      twitter: {
        card: "summary",
        description,
      },
    }),
    robots: robotsForInventoryCount(totalProducts),
  }
}

export default function MakerProfilePage(
  props: Parameters<typeof UserProfilePageContent>[0],
) {
  return (
    <Suspense fallback={<UserProfileSkeleton />}>
      <ProfileStructuredData {...props} />
      <UserProfilePageContent {...props} />
    </Suspense>
  )
}

async function ProfileStructuredData({
  params,
  searchParams,
}: Parameters<typeof UserProfilePageContent>[0]) {
  const { id } = await params
  const page = directoryPageNumber((await searchParams).page)
  const payload = await getUserProfilePayload(id, page)
  if (!payload) return null

  const fullName =
    `${payload.profile.firstName ?? ""} ${payload.profile.lastName ?? ""}`.trim() ||
    "Shipyard maker"

  const profilePath = directoryPath(userPath(id), { page })
  const baseBreadcrumbs = [
    { name: "Home", path: HOME_PATH },
    { name: "Makers", path: USERS_PATH },
    { name: fullName, path: profilePath },
  ]
  const structuredData = buildProfilePageJsonLd({
    profileId: id,
    fullName,
    profilePath,
    avatarUrl: null,
    products: payload.productsPage.items.map((product) => ({
      slug: product.slug,
    })),
    breadcrumbs: baseBreadcrumbs,
  })

  return (
    <>
      <CoreStructuredData
        scriptKeyPrefix={`user-${id}`}
        webPage={{ path: profilePath, name: fullName }}
        breadcrumbs={{ items: baseBreadcrumbs }}
      />
      <JsonLdScript
        data={structuredData.person}
        scriptKey={`user-${id}-person`}
      />
      {structuredData.products ? (
        <JsonLdScript
          data={structuredData.products}
          scriptKey={`user-${id}-products`}
        />
      ) : null}
    </>
  )
}
