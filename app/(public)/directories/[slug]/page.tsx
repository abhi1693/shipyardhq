import { Suspense } from "react"
import { DirectorySkeleton } from "@/components/templates/public/directories/DirectorySkeleton"
import { notFound } from "next/navigation"
import { DirectoryGuide } from "@/components/templates/public/directories/DirectoryGuide"
import { getGuide } from "@/lib/directories/collections"
import { guideDescription, guideTitle } from "@/lib/directories/content"
import { directoryPageMetadata } from "@/lib/directories/seo"
import { directoryPath } from "@/lib/routes"
import { getSubmissionDirectories } from "@/lib/server/submissionDirectories"

type Props = { params: Promise<{ slug: string }> }
export async function generateStaticParams() {
  const items = await getSubmissionDirectories()
  return items.length
    ? items.map(({ slug }) => ({ slug }))
    : [{ slug: "__empty__" }]
}
async function resolveGuide({ params }: Props) {
  const { slug } = await params
  const guide = getGuide(await getSubmissionDirectories(), slug)
  if (!guide) notFound()
  return guide
}
export async function generateMetadata(props: Props) {
  const { item } = await resolveGuide(props)
  return directoryPageMetadata(
    guideTitle(item),
    guideDescription(item),
    directoryPath(item.slug),
    item,
  )
}
async function GuideContent(props: Props) {
  return <DirectoryGuide guide={await resolveGuide(props)} />
}

export default function DirectoryPage(props: Props) {
  return (
    <Suspense fallback={<DirectorySkeleton guide />}>
      <GuideContent {...props} />
    </Suspense>
  )
}
