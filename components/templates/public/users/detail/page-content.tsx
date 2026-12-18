import { Disclosure } from "@/components/atoms/disclosure"
import {
  directoryPageNumber,
  directoryPath,
  type DirectoryPageSearch,
} from "@/lib/directory-url"
import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"
import { USERS_PATH, userPath } from "@/lib/routes"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import Link from "next/link"
import { CalendarDays, BadgeCheck, Award } from "lucide-react"
import { MakersLayout } from "../MakersLayout"
import { MakerAvatar } from "../MakerAvatar"
import { getMakerAvatarUrl } from "@/actions/public/users/actions"
import { getPartnerSpotlightProducts } from "@/actions/public/products/featured"
import { TaxonomySponsorsSidebar } from "../../common/TaxonomySponsorsSidebar"
import { SponsorPromo } from "@/components/molecules/SponsorPromo"

import { UserFeedClient } from "@/components/templates/public/users/detail/UserFeedClient"
import {
  LatestMakerLaunch,
  EmptyUserProductFeed,
  UserProductList,
} from "@/components/templates/public/users/detail/UserProductFeed"
import { getUserProfilePayload } from "@/lib/users/page-cache"

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: DirectoryPageSearch
}

export async function UserProfilePageContent({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params
  const page = directoryPageNumber((await searchParams).page)
  const payload = await getUserProfilePayload(id, page)

  if (!payload || (page > 1 && !payload.productsPage.items.length)) notFound()

  const {
    profile,
    productsPage,
    totalProducts,
    categories,
    badges,
    earliestLaunch,
    verifiedCount,
  } = payload
  await connection()
  const [avatarUrl, partners] = await Promise.all([
    getMakerAvatarUrl(profile.clerkId),
    getPartnerSpotlightProducts(1),
  ])

  const fullName =
    `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim() ||
    "Shipyard maker"
  const initialFeedPage = productsPage.nextPage ?? productsPage.page + 1
  const badgeCount = badges.showcase.length + badges.overflow

  const latest = page === 1 ? productsPage.items[0] : undefined
  const remaining = latest ? productsPage.items.slice(1) : productsPage.items
  const firstDate =
    earliestLaunch &&
    new Intl.DateTimeFormat("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(earliestLaunch))
  function categoryRow(category: (typeof categories)[number]) {
    return (
      <li key={category.slug}>
        <Link href={directoryPath(USERS_PATH, { category: category.slug })}>
          <span>{category.name}</span>
          <span>{category.count.toLocaleString("en-US")}</span>
        </Link>
      </li>
    )
  }
  return (
    <MakersLayout
      pathname={userPath(id)}
      sidebar={
        <>
          {categories.length > 0 && (
            <section className="maker-details">
              <h2>Launch categories</h2>
              <ul>{categories.slice(0, 4).map(categoryRow)}</ul>
              {categories.length > 4 && (
                <Disclosure
                  summary={<>{categories.length - 4} more categories</>}
                >
                  <ul>{categories.slice(4).map(categoryRow)}</ul>
                </Disclosure>
              )}
            </section>
          )}
          {partners.length > 0 && (
            <div>
              <TaxonomySponsorsSidebar products={partners} />
              <SponsorPromo className="mt-2" />
            </div>
          )}
        </>
      }
    >
      <Link href={USERS_PATH} className="maker-back">
        All makers
      </Link>
      <header className="makers-heading maker-profile-heading">
        <MakerAvatar name={fullName} avatarUrl={avatarUrl} />
        <div>
          <h1>{fullName}</h1>
          <ul className="maker-byline">
            {firstDate && (
              <li>
                <CalendarDays size={14} aria-hidden /> First launch {firstDate}
              </li>
            )}
            {verifiedCount > 0 && (
              <li>
                <BadgeCheck size={15} aria-hidden />
                {verifiedCount} verified{" "}
                {verifiedCount === 1 ? "launch" : "launches"}
              </li>
            )}
            {badgeCount > 0 && (
              <li>
                <Award size={14} aria-hidden />
                {badgeCount} active {badgeCount === 1 ? "badge" : "badges"}
              </li>
            )}
          </ul>
        </div>
      </header>
      <section data-testid="user-feed-section">
        <h2 className="makers-launch-heading">
          Published launches{" "}
          <span>{totalProducts.toLocaleString("en-US")}</span>
        </h2>
        {productsPage.items.length ? (
          <>
            {latest && <LatestMakerLaunch latest={latest} />}
            {remaining.length > 0 && <UserProductList items={remaining} />}
            {productsPage.hasMore ? (
              <UserFeedClient
                key={JSON.stringify([profile.id, page])}
                userId={profile.id}
                initialItems={[]}
                initialPage={initialFeedPage}
                pageSize={productsPage.pageSize}
                initialHasMore={productsPage.hasMore}
              />
            ) : null}
          </>
        ) : (
          <EmptyUserProductFeed />
        )}
        <DirectoryPagination
          path={directoryPath(userPath(id), { page })}
          page={page}
          hasMore={productsPage.hasMore}
        />
      </section>
    </MakersLayout>
  )
}
