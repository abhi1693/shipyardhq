"use client"

import { Disclosure } from "@/components/atoms/disclosure"
import Link from "next/link"
import { Minus, Plus } from "lucide-react"
import { SkeletonRegion } from "@/components/atoms/skeleton"
import { MakerFeed } from "../MakerFeed"
import { MakerCardsSkeleton } from "./MakerCardsSkeleton"

import type { PublicUsersPageResult } from "@/actions/public/users/actions"
import { getPublicUsersPage } from "@/actions/public/users/server-actions"
import { MakerAvatar } from "../MakerAvatar"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { USERS_PATH, productPath, userPath } from "@/lib/routes"

type MakerListItem = PublicUsersPageResult["items"][number]

interface MakersFeedClientProps {
  category?: string
  query: string
  initialItems: MakerListItem[]
  initialPage: number
  pageSize: number
  initialHasMore: boolean
}

function MakersFeedClient({
  query,
  category,
  initialItems,
  initialPage,
  pageSize,
  initialHasMore,
}: MakersFeedClientProps) {
  if (!initialItems.length && !initialHasMore) {
    return (
      <section className="maker-no-results">
        <p>
          {category
            ? "No makers match these filters."
            : query
              ? "No makers found. Try another name."
              : "No makers have published a launch yet."}
        </p>
        {(category || query) && <Link href={USERS_PATH}>View all makers</Link>}
      </section>
    )
  }

  return (
    <MakerFeed
      initialItems={initialItems}
      initialPage={initialPage}
      initialHasMore={initialHasMore}
      fetchPage={(page) =>
        getPublicUsersPage({ page, pageSize, query, category })
      }
      placeholder={
        <SkeletonRegion label="Loading more makers" className="mt-3.5">
          <MakerCardsSkeleton count={Math.min(pageSize, 4)} />
        </SkeletonRegion>
      }
    >
      {(items) => (
        <ul className="makers-grid">
          {items.map((maker) => (
            <li key={maker.id}>
              <MakerCard maker={maker} filteredByCategory={Boolean(category)} />
            </li>
          ))}
        </ul>
      )}
    </MakerFeed>
  )
}

function MakerCard({
  maker,
  filteredByCategory,
}: {
  maker: MakerListItem
  filteredByCategory: boolean
}) {
  const name =
    [maker.firstName, maker.lastName].filter(Boolean).join(" ").trim() ||
    "Shipyard maker"
  const count = maker._count.products
  const [latest, ...otherLaunches] = maker.products
  return (
    <article className="maker-card">
      <Link href={userPath(maker.id)} className="maker-identity">
        <MakerAvatar name={name} avatarUrl={maker.avatarUrl} />
        <div>
          <h2>{name}</h2>
          <span>
            {count.toLocaleString("en-US")}{" "}
            {count === 1 ? "launch" : "launches"}
          </span>
        </div>
      </Link>
      {latest && (
        <div className="maker-work">
          <div className="maker-launch-caption">
            <h3 className="maker-work-heading">
              {filteredByCategory ? "Latest in category" : "Latest launch"}
            </h3>
            <span className="maker-category-name">{latest.category.name}</span>
          </div>
          <Link href={productPath(latest.slug)} className="maker-launch-link">
            <span className="maker-launch-logo" aria-hidden>
              <ProductLogoImage
                src={latest.logo}
                name={latest.name}
                width={38}
                height={38}
              />
            </span>
            <span className="maker-launch-copy">
              <strong>{latest.name}</strong>
              {latest.tagline && <span>{latest.tagline}</span>}
            </span>
          </Link>
        </div>
      )}
      {otherLaunches.length > 0 && (
        <Disclosure
          className="maker-other-launches"
          showIndicator={false}
          summary={
            <>
              More launches
              <Plus size={14} aria-hidden="true" />
              <Minus size={14} aria-hidden="true" />
            </>
          }
        >
          <ul aria-label={`More launches by ${name}`}>
            {otherLaunches.map((product) => (
              <li key={product.slug}>
                <Link href={productPath(product.slug)}>{product.name}</Link>
              </li>
            ))}
          </ul>
        </Disclosure>
      )}
    </article>
  )
}

export default MakersFeedClient
