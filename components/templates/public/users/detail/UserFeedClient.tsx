"use client"

import { MakerFeed } from "../MakerFeed"
import { MoreProductsSkeleton } from "../../browse/ProductRowsSkeleton"

import type { HomepageFeedItem } from "@/lib/server/homepage/feed"
import { getUserProductsPage } from "@/actions/public/users/server-actions"
import { UserProductList } from "./UserProductFeed"

interface UserFeedClientProps {
  userId: string
  initialItems: HomepageFeedItem[]
  initialPage: number
  pageSize: number
  initialHasMore: boolean
}

export function UserFeedClient({
  userId,
  initialItems,
  initialPage,
  pageSize,
  initialHasMore,
}: UserFeedClientProps) {
  return (
    <MakerFeed
      initialItems={initialItems}
      initialPage={initialPage}
      initialHasMore={initialHasMore}
      fetchPage={(page) => getUserProductsPage({ userId, page, pageSize })}
      placeholder={
        <div className="browse-list">
          <MoreProductsSkeleton count={pageSize} />
        </div>
      }
    >
      {(items) => (items.length ? <UserProductList items={items} /> : null)}
    </MakerFeed>
  )
}
