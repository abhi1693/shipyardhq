import { directoryPath } from "@/lib/directory-url"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { getCurrentLeaderboardWindow } from "@/lib/server/leaderboard/v2"
import { parseMonthKey } from "@/lib/server/leaderboard/months"
import {
  currentMonthlyLeaderboardPath,
  monthlyLeaderboardPath,
} from "@/lib/routes"

export default function MonthlyLeaderboardPage(props: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={null}>
      <MonthlyLeaderboardRedirect {...props} />
    </Suspense>
  )
}

async function MonthlyLeaderboardRedirect({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = (await searchParams) ?? {}
  const category = (
    Array.isArray(sp.category) ? sp.category[0] : sp.category
  )?.trim()
  const rawMonth = sp.month
  const monthParam = Array.isArray(rawMonth) ? rawMonth[0] : rawMonth

  if (monthParam) {
    const parsed = parseMonthKey(monthParam)
    if (parsed) {
      const month = parsed.getUTCMonth() + 1
      const year = parsed.getUTCFullYear()
      redirect(directoryPath(monthlyLeaderboardPath(year, month), { category }))
    }
  }

  const { periodStart } = getCurrentLeaderboardWindow()

  // Redirect to the new monthly path; keep old month key redirect for compatibility.
  return redirect(
    directoryPath(currentMonthlyLeaderboardPath(periodStart), { category }),
  )
}
