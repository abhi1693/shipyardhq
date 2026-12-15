import { redirect } from "next/navigation"
import { directoryPath } from "@/lib/directory-url"
import { currentMonthlyLeaderboardPath } from "@/lib/routes"
import { parseMonthKey } from "@/lib/server/leaderboard/months"

export function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const category = params.get("category")?.trim()
  const monthKey = params.get("month") ?? undefined
  const month = parseMonthKey(monthKey) ?? new Date()
  redirect(directoryPath(currentMonthlyLeaderboardPath(month), { category }))
}
