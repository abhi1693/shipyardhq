import { cache } from "react"
import { notFound } from "next/navigation"
import type { Metadata } from "next"

import { getPeriodicLeaderboardByParams } from "@/actions/public/leaderboard/actions"
import { PeriodicLeaderboardView } from "@/components/templates/public/leaderboard/periodic/view"
import { directoryPath } from "@/lib/directory-url"
import { buildPageMetadata } from "@/lib/metadata"
import {
  dailyLeaderboardPath,
  monthlyLeaderboardPath,
  weeklyLeaderboardPath,
} from "@/lib/routes"
import { robotsForInventoryCount } from "@/lib/seo/indexing"

type ArchiveProps = {
  params: Promise<{ year: string; month?: string; day?: string; week?: string }>
  searchParams: Promise<{ category?: string | string[] }>
}
const periodNames = { day: "Daily", week: "Weekly", month: "Monthly" } as const

export function createArchivePage(period: keyof typeof periodNames) {
  const load = cache(
    async (
      year: number,
      interval: number,
      day: number | undefined,
      category: string | undefined,
    ) => {
      const parts =
        period === "week" ? { week: interval } : { month: interval, day }
      const leaderboard = await getPeriodicLeaderboardByParams({
        period,
        year,
        ...parts,
        categorySlug: category,
        limit: 100,
      })
      if (!leaderboard) notFound()
      return leaderboard
    },
  )

  async function readArchive({ params, searchParams }: ArchiveProps) {
    const { year, month, week, day } = await params
    const { category: currentCategory } = await searchParams
    const category =
      (Array.isArray(currentCategory)
        ? currentCategory[0]
        : currentCategory
      )?.trim() || undefined
    const yearNumber = Number(year)
    const interval = Number(period === "week" ? week : month)
    const leaderboard = await load(
      yearNumber,
      interval,
      day === undefined ? undefined : Number(day),
      category,
    )
    const path =
      period === "day"
        ? dailyLeaderboardPath(yearNumber, interval, Number(day))
        : period === "week"
          ? weeklyLeaderboardPath(yearNumber, interval)
          : monthlyLeaderboardPath(yearNumber, interval)
    return {
      leaderboard,
      category,
      canonical: directoryPath(path, { category }),
    }
  }

  async function generateMetadata(props: ArchiveProps): Promise<Metadata> {
    const { leaderboard, category, canonical } = await readArchive(props)
    return {
      ...buildPageMetadata({
        title: `${periodNames[period]} leaderboard — ${leaderboard.periodLabel}`,
        description: `Top Shipyard products for ${leaderboard.periodLabel}, ranked by points.`,
        canonical,
      }),
      robots: category
        ? robotsForInventoryCount(leaderboard.products.length)
        : undefined,
    }
  }

  async function ArchivePage(props: ArchiveProps) {
    const { leaderboard, category } = await readArchive(props)
    return (
      <PeriodicLeaderboardView
        leaderboard={leaderboard}
        categorySlug={category}
      />
    )
  }
  return { generateMetadata, ArchivePage }
}
