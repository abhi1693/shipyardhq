import { redirect } from "next/navigation"
import { directoryPath } from "@/lib/directory-url"
import { getIsoWeekYearAndNumber } from "@/lib/server/leaderboard/weeks"
import { weeklyLeaderboardPath } from "@/lib/routes"

export function GET(request: Request) {
  const category = new URL(request.url).searchParams.get("category")?.trim()
  const { year, week } = getIsoWeekYearAndNumber(new Date())
  redirect(directoryPath(weeklyLeaderboardPath(year, week), { category }))
}
