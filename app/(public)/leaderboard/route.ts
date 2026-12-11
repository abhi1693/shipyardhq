import { redirect } from "next/navigation"
import { directoryPath } from "@/lib/directory-url"
import { currentDailyLeaderboardPath } from "@/lib/routes"

export function GET(request: Request) {
  const category = new URL(request.url).searchParams.get("category")?.trim()
  redirect(directoryPath(currentDailyLeaderboardPath(new Date()), { category }))
}
