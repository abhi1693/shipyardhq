import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import {
  RankingsSkeleton,
  rankingPath,
} from "@/components/templates/public/leaderboard/Rankings"

async function TodaysLeaderboard({ searchParams }: PageProps<"/leaderboard">) {
  await connection()
  const { category } = await searchParams
  return redirect(
    rankingPath(
      "day",
      new Date(),
      (Array.isArray(category) ? category[0] : category)?.trim(),
    ),
  )
}

export default function LeaderboardPage(props: PageProps<"/leaderboard">) {
  return (
    <Suspense fallback={<RankingsSkeleton />}>
      <TodaysLeaderboard {...props} />
    </Suspense>
  )
}
