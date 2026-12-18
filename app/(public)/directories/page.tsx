import { Suspense } from "react"
import { DirectorySkeleton } from "@/components/templates/public/directories/DirectorySkeleton"
import { DirectoryListing } from "@/components/templates/public/directories/DirectoryListing"
import { getListing } from "@/lib/directories/collections"
import { directoryPageMetadata } from "@/lib/directories/seo"
import { DIRECTORIES_PATH } from "@/lib/routes"
import { getSubmissionDirectories } from "@/lib/server/submissionDirectories"

export const metadata = directoryPageMetadata(
  "Startup directories for app submissions",
  "Find where to submit your app. Compare free and paid startup directories, eligibility, link requirements and Domain Ratings. Open each guide for steps and sources.",
  DIRECTORIES_PATH,
)

async function DirectoryCatalog() {
  const listing = getListing(await getSubmissionDirectories())!
  return <DirectoryListing listing={listing} />
}

export default function DirectoriesPage() {
  return (
    <Suspense fallback={<DirectorySkeleton />}>
      <DirectoryCatalog />
    </Suspense>
  )
}
